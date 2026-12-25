/** Shorter values are not real secrets; replacing them would garble messages. */
const MIN_SECRET_LENGTH = 8;

/** Replaces every secret in a message with `***`. */
export function redactSecrets(message: string, secrets: readonly string[]): string {
  return secrets
    .filter((secret) => secret.length >= MIN_SECRET_LENGTH)
    .reduce((text, secret) => text.replaceAll(secret, '***'), message);
}
