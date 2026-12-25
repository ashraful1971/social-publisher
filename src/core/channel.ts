export type Credentials = Readonly<Record<string, string>>;

/** One connected account on one platform, such as a Facebook page or a YouTube channel. */
export interface Channel {
  readonly id: string;
  readonly platform: string;
  readonly name: string;
  /** Secrets, such as access tokens. */
  readonly credentials: Credentials;
  /** Non-secret options, such as a privacy level. */
  readonly settings?: Readonly<Record<string, string>>;
}
