// A cat of a clan's cast, as src/clancast.js clanCast() builds it.
export interface CastMember {
  readonly id: string;
  readonly clan: string;
  readonly slot: number;
  readonly rank: string;
  readonly name: string;
  readonly breed: string;
  readonly style: object;
}
