import { expect } from 'chai';
import { tileCost } from '../numbers';

describe('tileCost', (): void => {
  it("should cost as Civilization V's tiles do: 15 for the first, then more each time", (): void => {
    expect(tileCost(0)).to.equal(15);
    // 15 + 10 ^ 1.1, 15 + 20 ^ 1.1, ...
    expect(tileCost(1)).to.equal(27);
    expect(tileCost(2)).to.equal(41);
    expect(tileCost(5)).to.equal(88);
  });
});
