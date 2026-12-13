"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.purchaseLog = exports.recordPurchase = exports.logPurchases = void 0;
// Only for a game the harness asks it of (`logPurchases`): kept in no other.
const logs = new WeakMap();
/** Keeps the tiles bought with gold in `game` from now on, for the harness to check. */
const logPurchases = (game) => {
    if (!logs.has(game)) {
        logs.set(game, []);
    }
};
exports.logPurchases = logPurchases;
/** Notes a tile bought with gold, in a game whose purchases are kept. */
const recordPurchase = (game, purchase) => {
    var _a;
    (_a = logs.get(game)) === null || _a === void 0 ? void 0 : _a.push(purchase);
};
exports.recordPurchase = recordPurchase;
/** The tiles bought with gold in `game` since `logPurchases`, oldest first: none, if they weren't kept. */
const purchaseLog = (game) => { var _a; return (_a = logs.get(game)) !== null && _a !== void 0 ? _a : []; };
exports.purchaseLog = purchaseLog;
exports.default = exports.purchaseLog;
//# sourceMappingURL=purchaseLog.js.map