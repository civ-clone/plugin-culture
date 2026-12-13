"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.TempleChantsBelief = exports.AncestorTalesBelief = void 0;
const Belief_1 = __importStar(require("@civ-clone/core-religion/Belief"));
// The beliefs Culture and Religion have together, offered after Religion's own. What each does is `registerRules`'s.
/** A pantheon belief: each of the player's Shrines makes culture. Civilization V's Ancestor Worship, as Brave New World has it. */
class AncestorTalesBelief extends Belief_1.default {
}
exports.AncestorTalesBelief = AncestorTalesBelief;
/** A follower belief: a Temple in a city following the religion makes culture. Civilization V's Choral Music. */
class TempleChantsBelief extends Belief_1.FollowerBelief {
}
exports.TempleChantsBelief = TempleChantsBelief;
//# sourceMappingURL=Beliefs.js.map