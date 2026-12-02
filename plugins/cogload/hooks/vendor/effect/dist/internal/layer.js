import { isContext } from "../Context.js";
import { dual } from "../Function.js";
import { buildWithMemoMap, buildWithScope, makeMemoMapUnsafe, mergeAll } from "../Layer.js";
import { isEffect } from "./core.js";
import { flatMap, provideContext, scopedWith } from "./effect.js";
// ../../node_modules/.pnpm/effect@4.2.0/node_modules/effect/dist/internal/layer.js
const provideLayer = (self, layer, options) => scopedWith((scope) => flatMap(options?.local ? buildWithMemoMap(layer, makeMemoMapUnsafe(), scope) : buildWithScope(layer, scope), (context) => provideContext(self, context)));
/** @internal */
const provide = /*#__PURE__*/ dual((args) => isEffect(args[0]), (self, source, options) => isContext(source) ? provideContext(self, source) : provideLayer(self, Array.isArray(source) ? mergeAll(...source) : source, options));
export { provide };
