from datetime import datetime, timedelta, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, status
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.core.deps import get_current_user, token_satisfies_mfa
from app.core.rate_limit import limit_identifier, rate_limit
from app.core.security import (
    create_mfa_challenge_token,
    create_token,
    decode_token,
    generate_reset_token,
    hash_password,
    hash_reset_token,
    password_marker,
    verify_password,
)
from app.database import get_db
from app.services.site_features import get_site_features
from app.models.password_reset_token import PasswordResetToken
from app.models.student_profile import StudentProfile
from app.models.user import Role, User
from app.schemas.user import (
    ChangePasswordRequest,
    ForgotPasswordRequest,
    GoogleAuthRequest,
    MfaChallenge,
    PhoneNumberUpdate,
    RefreshRequest,
    ResetPasswordRequest,
    TokenPair,
    UserCreate,
    UserLogin,
    UserRead,
    UserSelfUpdate,
)
from app.services.google_contacts import sync_google_contact
from app.services.referrals import referrer_for
from app.services.mailer import trigger_email
from app.services.two_factor import is_enabled as two_factor_enabled
from app.services.two_factor import note_signin

RESET_TOKEN_TTL = timedelta(minutes=30)

router = APIRouter(prefix="/api/auth", tags=["auth"])
settings = get_settings()


def _issue_token_pair(
    user: User, *, mfa: bool = False, mfa_at: int | None = None, device_token: str | None = None
) -> TokenPair:
    """`mfa` is True only once the second sign-in step passed (or, inside an
    authenticated request, when the caller's own token already had it).
    `mfa_at` keeps the original second-step time on refreshes (default:
    now)."""
    has_phone = user.phone_number is not None
    if mfa and mfa_at is None:
        mfa_at = int(datetime.now(timezone.utc).timestamp())
    return TokenPair(
        access_token=create_token(user.id, user.role.value, "access", has_phone, mfa, mfa_at),
        refresh_token=create_token(user.id, user.role.value, "refresh", has_phone, mfa, mfa_at),
        device_token=device_token,
    )


def _session_mfa(user: User) -> bool:
    """For token reissues inside an authenticated request: get_current_user
    already refused tokens without the mfa claim when 2FA is on, so the
    caller's session passed the second step exactly when 2FA is on."""
    return two_factor_enabled(user)


async def complete_first_step(db: AsyncSession, user: User, request: Request) -> TokenPair | MfaChallenge:
    """The end of every first sign-in step (password, Google, reset link):
    accounts with two-step sign-in get a challenge, never tokens."""
    if two_factor_enabled(user):
        return MfaChallenge(mfa_token=create_mfa_challenge_token(user.id, password_marker(user.password_hash)))
    device_token = await note_signin(db, user, request)
    return _issue_token_pair(user, device_token=device_token)


SIGNUPS_CLOSED = "New sign-ups are closed for now. If you already have an account, log in."


async def _ensure_signups_open(db: AsyncSession) -> None:
    """P6-23: Site Features → "Allow new sign-ups". Existing accounts can always log in."""
    if not (await get_site_features(db)).signups_enabled:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=SIGNUPS_CLOSED)


@router.post(
    "/register",
    response_model=TokenPair,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit("register", 20, 3600))],
)
async def register(payload: UserCreate, db: AsyncSession = Depends(get_db)) -> TokenPair:
    await _ensure_signups_open(db)
    existing = await db.scalar(select(User).where(User.email == payload.email))
    if existing is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")

    referrer = await referrer_for(db, payload.referral_code, payload.email)
    user = User(
        name=payload.name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        phone_number=payload.phone_number,
        role=Role.STUDENT,
        referred_by_id=referrer.id if referrer else None,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    trigger_email("user_welcome", user.email, {"user_name": user.name, "user_email": user.email})
    sync_google_contact("signup", user.name, user.email, user.phone_number)
    return _issue_token_pair(user)


@router.post(
    "/login", response_model=TokenPair | MfaChallenge, dependencies=[Depends(rate_limit("login", 30, 300))]
)
async def login(payload: UserLogin, request: Request, db: AsyncSession = Depends(get_db)) -> TokenPair | MfaChallenge:
    limit_identifier("login", payload.email, 10, 900)
    user = await db.scalar(select(User).where(User.email == payload.email))
    if user is None or user.password_hash is None or not verify_password(
        payload.password, user.password_hash
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )
    return await complete_first_step(db, user, request)


@router.post(
    "/google", response_model=TokenPair | MfaChallenge, dependencies=[Depends(rate_limit("google", 30, 300))]
)
async def google_auth(
    payload: GoogleAuthRequest, request: Request, db: AsyncSession = Depends(get_db)
) -> TokenPair | MfaChallenge:
    if not settings.google_client_id:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Google sign-in is not configured",
        )

    try:
        claims = google_id_token.verify_oauth2_token(
            payload.id_token, google_requests.Request(), settings.google_client_id
        )
    except ValueError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid Google token")

    google_sub = claims["sub"]
    email = claims.get("email")
    if not email or not claims.get("email_verified"):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Google email not verified")
    name = claims.get("name") or email.split("@")[0]
    picture = claims.get("picture")

    user = await db.scalar(select(User).where(User.google_sub == google_sub))
    if user is None:
        # Link to an existing email/password account with the same
        # (Google-verified) email rather than erroring on a duplicate.
        user = await db.scalar(select(User).where(User.email == email))
        is_new_user = user is None
        if user is not None:
            user.google_sub = google_sub
        else:
            await _ensure_signups_open(db)
            referrer = await referrer_for(db, payload.referral_code, email)
            user = User(
                name=name,
                email=email,
                password_hash=None,
                phone_number=None,
                google_sub=google_sub,
                role=Role.STUDENT,
                referred_by_id=referrer.id if referrer else None,
            )
            db.add(user)
        await db.commit()
        await db.refresh(user)
        if is_new_user:
            trigger_email("user_welcome", user.email, {"user_name": user.name, "user_email": user.email})
            sync_google_contact("signup", user.name, user.email, user.phone_number)

    if picture and user.role == Role.STUDENT:
        # Backfill the profile photo from Google on every Google sign-in, but
        # only while the student hasn't set one themselves (via
        # /student/profile) -- never clobber a manual upload.
        profile = await db.scalar(select(StudentProfile).where(StudentProfile.user_id == user.id))
        if profile is None:
            db.add(StudentProfile(user_id=user.id, avatar_url=picture))
            await db.commit()
        elif profile.avatar_url is None:
            profile.avatar_url = picture
            await db.commit()

    # Admins and instructors with two-step sign-in still need their code.
    return await complete_first_step(db, user, request)


@router.post("/refresh", response_model=TokenPair)
async def refresh(payload: RefreshRequest, db: AsyncSession = Depends(get_db)) -> TokenPair:
    token_payload = decode_token(payload.refresh_token)
    if token_payload is None or token_payload.get("type") != "refresh":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")

    user = await db.get(User, UUID(token_payload["sub"]))
    if user is None or not token_satisfies_mfa(user, token_payload):
        # Includes refresh tokens from before two-step sign-in was switched
        # on: they must not mint new access tokens (P6-07).
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")
    mfa = token_payload.get("mfa") is True
    mfa_at = token_payload.get("mfa_at") if mfa else None
    return _issue_token_pair(user, mfa=mfa, mfa_at=int(mfa_at) if isinstance(mfa_at, (int, float)) else None)


def _user_read(user: User) -> UserRead:
    return UserRead(
        id=user.id,
        name=user.name,
        email=user.email,
        phone_number=user.phone_number,
        role=user.role,
        has_password=user.password_hash is not None,
        has_google=user.google_sub is not None,
        created_at=user.created_at,
    )


@router.get("/me", response_model=UserRead)
async def me(user: User = Depends(get_current_user)) -> UserRead:
    return _user_read(user)


@router.patch("/me", response_model=UserRead)
async def update_me(
    payload: UserSelfUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UserRead:
    """Self-service personal details (My Profile > Profile). Only the display
    name for now -- email is the login identity, and phone goes through
    PATCH /me/phone because it reissues tokens."""
    name_changed = user.name != payload.name
    user.name = payload.name
    await db.commit()
    await db.refresh(user)
    if name_changed:
        # Keep the Google contact's name in step, like register/phone do.
        sync_google_contact("profile_update", user.name, user.email, user.phone_number)
    return _user_read(user)


@router.patch("/me/phone", response_model=TokenPair)
async def update_phone(
    payload: PhoneNumberUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> TokenPair:
    user.phone_number = payload.phone_number
    await db.commit()
    await db.refresh(user)
    sync_google_contact("phone_gate", user.name, user.email, user.phone_number)
    # Reissue tokens so the access token's has_phone claim flips immediately
    # — otherwise the proxy phone-gate would keep blocking until the old
    # token expires, since JWTs aren't re-checked against the DB per request.
    return _issue_token_pair(user, mfa=_session_mfa(user))


@router.post(
    "/forgot-password",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(rate_limit("forgot_password", 10, 3600))],
)
async def forgot_password(payload: ForgotPasswordRequest, db: AsyncSession = Depends(get_db)) -> None:
    limit_identifier("forgot_password", payload.email, 5, 3600)
    user = await db.scalar(select(User).where(User.email == payload.email))
    if user is not None:
        # One live token per user -- clears out any earlier unused/expired
        # request rather than letting multiple valid links pile up.
        await db.execute(delete(PasswordResetToken).where(PasswordResetToken.user_id == user.id))

        raw_token, token_hash = generate_reset_token()
        db.add(
            PasswordResetToken(
                user_id=user.id,
                token_hash=token_hash,
                expires_at=datetime.now(timezone.utc) + RESET_TOKEN_TTL,
            )
        )
        await db.commit()

        reset_url = f"{settings.frontend_base_url}/reset-password?token={raw_token}"
        trigger_email(
            "password_reset_requested",
            user.email,
            {"user_name": user.name, "reset_url": reset_url},
        )
    # Always 204, whether or not the email matched an account -- otherwise
    # the response itself would let a caller enumerate registered emails.


@router.post(
    "/reset-password",
    response_model=TokenPair | MfaChallenge,
    dependencies=[Depends(rate_limit("reset_password", 20, 3600))],
)
async def reset_password(
    payload: ResetPasswordRequest, request: Request, db: AsyncSession = Depends(get_db)
) -> TokenPair | MfaChallenge:
    token_hash = hash_reset_token(payload.token)
    reset_token = await db.scalar(
        select(PasswordResetToken).where(PasswordResetToken.token_hash == token_hash)
    )
    now = datetime.now(timezone.utc)
    if (
        reset_token is None
        or reset_token.used_at is not None
        or reset_token.expires_at < now
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This reset link is invalid or has expired. Please request a new one.",
        )

    user = await db.get(User, reset_token.user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="This reset link is invalid")

    user.password_hash = hash_password(payload.password)
    reset_token.used_at = now
    await db.commit()
    await db.refresh(user)

    trigger_email("password_changed", user.email, {"user_name": user.name})
    # A reset link proves the inbox, not the authenticator: two-step
    # sign-in still asks for a code before any session is issued.
    return await complete_first_step(db, user, request)


@router.patch("/me/password", status_code=status.HTTP_204_NO_CONTENT)
async def change_password(
    payload: ChangePasswordRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> None:
    if user.password_hash is not None:
        if not payload.current_password or not verify_password(
            payload.current_password, user.password_hash
        ):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Current password is incorrect",
            )

    user.password_hash = hash_password(payload.new_password)
    await db.commit()

    trigger_email("password_changed", user.email, {"user_name": user.name})
