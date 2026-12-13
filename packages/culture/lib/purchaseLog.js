"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.purchaseLog = void 0;
const logs = new WeakMap();
/** The tiles bought with gold in `game`, while it has run in this process, oldest first. */
const purchaseLog = (game) => {
    var _a;
    const log = (_a = logs.get(game)) !== null && _a !== void 0 ? _a : [];
    logs.set(game, log);
    return log;
};
exports.purchaseLog = purchaseLog;
exports.default = exports.purchaseLog;
//# sourceMappingURL=purchaseLog.js.map