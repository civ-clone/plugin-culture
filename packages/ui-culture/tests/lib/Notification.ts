// web-renderer's `@civ-clone/ui-protocol/Notification` stood in for, as it isn't on npm: what it's made with, kept.
export class Notification {
  constructor(
    public key: string,
    public data: unknown,
    public ownerOnly: boolean
  ) {}
}

export default Notification;
