/** One connected account on one platform, such as a Facebook page or a YouTube channel. */
export interface Channel {
  readonly id: string;
  readonly platform: string;
  readonly name: string;
  readonly credentials: Readonly<Record<string, string>>;
}
