/** LinkedIn links for a certificate: "Add to profile" pre-fills the
 * Licenses & certifications form; "Share" opens a post with our text and
 * the public verify link (whose og:image shows the certificate). */

export const ISSUER = "WebMagic Informatica";

export type ShareableCertificate = {
  title: string;
  certificate_number: string;
  issued_at: string;
};

export function verifyUrl(origin: string, certificateNumber: string): string {
  return `${origin.replace(/\/$/, "")}/certificates/verify/${encodeURIComponent(certificateNumber)}`;
}

export function addToProfileUrl(origin: string, cert: ShareableCertificate): string {
  const issued = new Date(cert.issued_at);
  const params = new URLSearchParams({
    startTask: "CERTIFICATION_NAME",
    name: cert.title,
    organizationName: ISSUER,
    issueYear: String(issued.getUTCFullYear()),
    issueMonth: String(issued.getUTCMonth() + 1),
    certUrl: verifyUrl(origin, cert.certificate_number),
    certId: cert.certificate_number,
  });
  return `https://www.linkedin.com/profile/add?${params.toString()}`;
}

export function sharePostText(origin: string, cert: ShareableCertificate): string {
  return (
    `I just completed "${cert.title}" on ${ISSUER} and earned my certificate! 🎉\n\n` +
    `Hands-on labs, quizzes and real practice. The course is free if you want to start too:\n` +
    `${verifyUrl(origin, cert.certificate_number)}\n\n#learning #cloud #devops #ai`
  );
}

export function sharePostUrl(origin: string, cert: ShareableCertificate): string {
  return `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(sharePostText(origin, cert))}`;
}
