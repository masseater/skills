import { get } from "../Context.js";
import { dual } from "../Function.js";
import { empty, get as get$1, has, remove, set } from "../MutableHashMap.js";
import { getOrUndefined } from "../Option.js";
import { makeEntry } from "../Request.js";
import { Scheduler } from "../Scheduler.js";
import { exitDie, isEffect, withFiber } from "./core.js";
import { callback, exitInterrupt, flatMap, getCurrentFiber, onExit, runForkWith, suspend, sync, void as void_ } from "./effect.js";
// ../../node_modules/.pnpm/effect@4.2.0/node_modules/effect/dist/internal/request.js
/** @internal */
const request = /*#__PURE__*/ dual(2, (self, resolver) => {
	const withResolver = (resolver) => callback((resume) => {
		const entry = addEntry(resolver, self, resume, getCurrentFiber());
		return maybeRemoveEntry(resolver, entry);
	});
	return isEffect(resolver) ? flatMap(resolver, withResolver) : withResolver(resolver);
});
/** @internal */
const requestUnsafe = (self, options) => {
	const entry = addEntry(options.resolver, self, options.onExit, {
		context: options.context,
		cache: { scheduler: get(options.context, Scheduler) }
	});
	return () => removeEntryUnsafe(options.resolver, entry);
};
/**
* Pending batches of resolvers whose `batchKey` is in this set match keys with
* `Equal` instead of by reference.
*
* @internal
*/
const equalBatchKeys = /*#__PURE__*/ new WeakSet();
const makeBatchMap = (resolver) => {
	if (!equalBatchKeys.has(resolver.batchKey)) return /* @__PURE__ */ new Map();
	const map = empty();
	return {
		get: (key) => getOrUndefined(get$1(map, key)),
		has: (key) => has(map, key),
		set: (key, batch) => set(map, key, batch),
		delete: (key) => remove(map, key)
	};
};
const pendingBatches = /*#__PURE__*/ new WeakMap();
const makeBatch = (key, context, resolver, map) => {
	const batch = {
		key,
		context,
		resolver,
		map,
		entrySet: /* @__PURE__ */ new Set(),
		entries: /* @__PURE__ */ new Set(),
		delayEffect: flatMap(withFiber((delayFiber) => {
			batch.fiber = delayFiber;
			return batch.resolver.delay;
		}), (_) => runBatch(batch)),
		run: onExit(suspend(() => batch.resolver.runAll(Array.from(batch.entries), batch.key)), (exit) => {
			for (const entry of batch.entrySet) entry.completeUnsafe(exit._tag === "Success" ? exitDie(new Error("Effect.request: RequestResolver did not complete request", { cause: entry.request })) : exit);
			batch.entries.clear();
			return void_;
		})
	};
	return batch;
};
const addEntry = (resolver, request, resume, fiber) => {
	let batchMap = pendingBatches.get(resolver);
	if (!batchMap) {
		batchMap = makeBatchMap(resolver);
		pendingBatches.set(resolver, batchMap);
	}
	let batch;
	let completed = false;
	const entry = makeEntry({
		request,
		context: fiber.context,
		uninterruptible: false,
		completeUnsafe(effect) {
			if (completed) return;
			completed = true;
			if (batch && !batch.entrySet.delete(entry)) return;
			resume(effect);
		}
	});
	if (resolver.preCheck !== void 0 && !resolver.preCheck(entry)) return entry;
	const key = resolver.batchKey(entry);
	batch = batchMap.get(key);
	const isNewBatch = batch === void 0;
	if (!batch) {
		batch = makeBatch(key, fiber.context, resolver, batchMap);
		batchMap.set(key, batch);
	}
	batch.entrySet.add(entry);
	batch.entries.add(entry);
	if (isNewBatch) {
		const delayFiber = runForkWith(fiber.context)(batch.delayEffect, { scheduler: fiber.cache.scheduler });
		if (completed || batchMap.get(key) !== batch) return entry;
		batch.fiber = delayFiber;
	}
	if (batch.resolver.collectWhile(batch.entries)) return entry;
	batch.fiber.interruptUnsafe(fiber.id);
	runForkWith(batch.context)(runBatch(batch), { scheduler: get(batch.context, Scheduler) });
	return entry;
};
const removeEntryUnsafe = (resolver, entry) => {
	if (entry.uninterruptible) return;
	const batchMap = pendingBatches.get(resolver);
	if (!batchMap) return;
	const key = resolver.batchKey(entry);
	const batch = batchMap.get(key);
	if (!batch) return;
	if (!batch.entries.delete(entry)) return;
	batch.entrySet.delete(entry);
	let fiber;
	if (batch.entries.size === 0) {
		batchMap.delete(key);
		fiber = batch.fiber;
	}
	entry.completeUnsafe(exitInterrupt());
	fiber?.interruptUnsafe();
};
const maybeRemoveEntry = (resolver, entry) => sync(() => removeEntryUnsafe(resolver, entry));
function runBatch(batch) {
	if (!batch.map.has(batch.key)) return void_;
	batch.map.delete(batch.key);
	return batch.run;
}
export { equalBatchKeys, request, requestUnsafe };
