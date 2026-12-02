import { __exportAll } from "../../_virtual/_rolldown/runtime.js";
import { Service, add, empty as empty$1, get, getOrUndefined, getUnsafe, make, merge as merge$1, mergeAll as mergeAll$1 } from "./Context.js";
import { await as _await, doneUnsafe, makeUnsafe } from "./Deferred.js";
import { constTrue, constUndefined, constant, dual, identity } from "./Function.js";
import { withFiber } from "./internal/core.js";
import { addFinalizer, andThen, as, catchCause as catchCause$1, catchTag as catchTag$1, catch_ as catch_$1, die, fail, failCause, flatMap as flatMap$1, forEach, makeSpanScoped, map, never, onExit, onExitPrimitive, orDie as orDie$1, provideContext, provideService, scopeAddFinalizerUnsafe, scoped, succeed as succeed$1, suspend as suspend$1, sync as sync$1, tap as tap$1, void as void_ } from "./internal/effect.js";
import { getStackTraceLimit, setStackTraceLimit } from "./internal/stackTraceLimit.js";
import { addSpanStackTrace } from "./internal/tracer.js";
import { pipeArguments } from "./Pipeable.js";
import { hasProperty } from "./Predicate.js";
import { CurrentStackFrame } from "./References.js";
import { Scope, close, forkUnsafe, makeUnsafe as makeUnsafe$1, provide as provide$1 } from "./Scope.js";
import { ParentSpan } from "./Tracer.js";
// ../../node_modules/.pnpm/effect@4.2.0/node_modules/effect/dist/Layer.js
var Layer_exports = /* @__PURE__ */ __exportAll({
	CurrentMemoMap: () => CurrentMemoMap,
	build: () => build,
	buildWithMemoMap: () => buildWithMemoMap,
	buildWithScope: () => buildWithScope,
	catch: () => catch_,
	catchCause: () => catchCause,
	catchTag: () => catchTag,
	effect: () => effect,
	effectContext: () => effectContext,
	effectDiscard: () => effectDiscard,
	empty: () => empty,
	flatMap: () => flatMap,
	forkMemoMap: () => forkMemoMap,
	forkMemoMapUnsafe: () => forkMemoMapUnsafe,
	fresh: () => fresh,
	fromBuild: () => fromBuild,
	fromBuildMemo: () => fromBuildMemo,
	isLayer: () => isLayer,
	launch: () => launch,
	makeMemoMap: () => makeMemoMap,
	makeMemoMapUnsafe: () => makeMemoMapUnsafe,
	merge: () => merge,
	mergeAll: () => mergeAll,
	mock: () => mock,
	orDie: () => orDie,
	parentSpan: () => parentSpan,
	provide: () => provide,
	provideMerge: () => provideMerge,
	satisfiesErrorType: () => satisfiesErrorType,
	satisfiesServicesType: () => satisfiesServicesType,
	satisfiesSuccessType: () => satisfiesSuccessType,
	span: () => span,
	succeed: () => succeed,
	succeedContext: () => succeedContext,
	suspend: () => suspend,
	sync: () => sync,
	syncContext: () => syncContext,
	tap: () => tap,
	tapCause: () => tapCause,
	tapError: () => tapError,
	unwrap: () => unwrap,
	updateService: () => updateService,
	withParentSpan: () => withParentSpan,
	withSpan: () => withSpan
});
const TypeId = "~effect/Layer";
const MemoMapTypeId = "~effect/Layer/MemoMap";
const makeMemoMapEntry = (memoMap, layer) => {
	const entry = {
		observers: 0,
		deferred: makeUnsafe(),
		scope: makeUnsafe$1(),
		finalizer: (exit) => suspend$1(() => {
			if (--entry.observers > 0) return void_;
			memoMap.map.delete(layer);
			return close(entry.scope, exit);
		})
	};
	return entry;
};
const memoMapObserve = (entry, scope) => {
	if (scope.state._tag === "Closed") return false;
	entry.observers++;
	scopeAddFinalizerUnsafe(scope, {}, entry.finalizer);
	return true;
};
/**
* Returns `true` if the specified value is a `Layer`, `false` otherwise.
*
* **Example** (Checking whether a value is a layer)
*
* ```ts import.meta.vitest
* import { Context, Effect, Layer } from "effect"
*
* class Database extends Context.Service<Database, {
*   readonly query: (sql: string) => Effect.Effect<string>
* }>()("Database") {}
*
* const dbLayer = Layer.succeed(Database, {
*   query: Effect.fn("Database.query")((sql: string) => Effect.succeed("result"))
* })
* const notALayer = { someProperty: "value" }
*
* Layer.isLayer(dbLayer) // => true
* Layer.isLayer(notALayer) // => false
* ```
*
* @stability stable
* @category guards
* @since 2.0.0
*/
const isLayer = (u) => hasProperty(u, TypeId);
const LayerProto = {
	[TypeId]: {
		_ROut: identity,
		_E: identity,
		_RIn: identity
	},
	pipe() {
		return pipeArguments(this, arguments);
	}
};
const fromBuildUnsafe = (build) => {
	const self = Object.create(LayerProto);
	self.build = build;
	return self;
};
/**
* Constructs a `Layer` from a function that uses a `MemoMap` and `Scope` to
* build the layer.
*
* **Details**
*
* The function receives a `MemoMap` for memoization and a `Scope` for resource management.
* A child scope is created, and if the build fails, the child scope is closed.
*
* **Example** (Constructing a layer from a build function)
*
* ```ts import.meta.vitest
* import { Context, Effect, Layer } from "effect"
*
* class Database extends Context.Service<Database, {
*   readonly query: (sql: string) => Effect.Effect<string>
* }>()("Database") {}
*
* const databaseLayer = Layer.fromBuild(() =>
*   Effect.sync(() =>
*     Context.make(Database, {
*       query: (sql: string) => Effect.succeed("result")
*     })
*   )
* )
*
* const program = Database.use((database) => database.query("SELECT 1"))
* Effect.runSync(Effect.provide(program, databaseLayer)) // => "result"
* ```
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
const fromBuild = (build) => fromBuildUnsafe((memoMap, scope) => {
	const layerScope = forkUnsafe(scope);
	return onExit(build(memoMap, layerScope), (exit) => exit._tag === "Failure" ? close(layerScope, exit) : void_);
});
/**
* Constructs a `Layer` from a function that uses a `MemoMap` and `Scope` to
* build the layer, with automatic memoization.
*
* **Details**
*
* This is similar to `fromBuild` but provides automatic memoization of the layer construction.
* The layer will be memoized based on the provided `MemoMap`.
*
* **Example** (Memoizing layer construction)
*
* ```ts import.meta.vitest
* import { Context, Effect, Layer } from "effect"
*
* class Database extends Context.Service<Database, {
*   readonly query: (sql: string) => Effect.Effect<string>
* }>()("Database") {}
*
* const databaseLayer = Layer.fromBuildMemo(() =>
*   Effect.sync(() =>
*     Context.make(Database, {
*       query: (sql: string) => Effect.succeed("result")
*     })
*   )
* )
*
* const program = Database.use((database) => database.query("SELECT 1"))
* Effect.runSync(Effect.provide(program, databaseLayer)) // => "result"
* ```
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
const fromBuildMemo = (build) => {
	const self = fromBuild((memoMap, scope) => memoMap.getOrElseMemoize(self, scope, build));
	return self;
};
var MemoMapImpl = class {
	get [MemoMapTypeId]() {
		return MemoMapTypeId;
	}
	parent;
	fresh;
	constructor(parent, fresh) {
		this.parent = parent;
		this.fresh = fresh;
	}
	map = /*#__PURE__*/ new Map();
	get(layer, scope) {
		const local = this.map.get(layer);
		if (local) {
			memoMapObserve(local, scope);
			return local.deferred.effect ?? _await(local.deferred);
		}
		if (this.fresh?.has(layer)) return void 0;
		return this.parent?.get(layer, scope);
	}
	getOrElseMemoize(layer, scope, build) {
		return suspend$1(() => {
			let deferred;
			return onExitPrimitive(suspend$1(() => {
				const existing = this.get(layer, scope);
				if (existing) return existing;
				const entry = makeMemoMapEntry(this, layer);
				if (!memoMapObserve(entry, scope)) return build(this, scope);
				deferred = entry.deferred;
				this.map.set(layer, entry);
				return build(this, entry.scope);
			}), (exit) => {
				if (deferred) doneUnsafe(deferred, exit);
			});
		});
	}
};
/**
* Constructs a `MemoMap` synchronously so it can be used to build additional layers.
*
* **Example** (Creating a memo map unsafely)
*
* ```ts import.meta.vitest
* import { Context, Effect, Layer } from "effect"
*
* class Database extends Context.Service<Database, {
*   readonly query: (sql: string) => Effect.Effect<string>
* }>()("Database") {}
*
* // Create a memo map for manual layer building
* const program = Effect.gen(function*() {
*   const memoMap = Layer.makeMemoMapUnsafe()
*   const scope = yield* Effect.scope
*
*   const dbLayer = Layer.succeed(Database, {
*     query: Effect.fn("Database.query")((sql: string) => Effect.succeed("result"))
*   })
*   const context = yield* Layer.buildWithMemoMap(dbLayer, memoMap, scope)
*
*   return Context.get(context, Database)
* })
*
* const database = Effect.runSync(Effect.scoped(program))
* Effect.runSync(database.query("SELECT 1")) // => "result"
* ```
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
const makeMemoMapUnsafe = () => new MemoMapImpl();
/**
* Constructs a child `MemoMap` synchronously, allowing it to reuse layers
* already memoized in the parent while isolating any new layer allocations to
* the child map.
*
* **When to use**
*
* Use to synchronously fork a memo map for manual layer building when child
* builds should see parent memoized layers without writing newly built layers
* back to the parent.
*
* **Details**
*
* Layers listed in the `fresh` option (since 4.2.0) are never looked up in the
* parent. Each is built again the first time the child uses it, then memoized
* in the child.
*
* @see {@link forkMemoMap} for allocating the child memo map inside `Effect`
* @see {@link makeMemoMapUnsafe} for creating a root memo map without a parent
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
const forkMemoMapUnsafe = (parent, options) => new MemoMapImpl(parent, options?.fresh ? new Set(options.fresh) : void 0);
/**
* Constructs a `MemoMap` effectfully so it can be used to build additional layers.
*
* **Example** (Creating a memo map in an effect)
*
* ```ts import.meta.vitest
* import { Context, Effect, Layer } from "effect"
*
* class Database extends Context.Service<Database, {
*   readonly query: (sql: string) => Effect.Effect<string>
* }>()("Database") {}
*
* // Create a memo map safely within an Effect
* const program = Effect.gen(function*() {
*   const memoMap = yield* Layer.makeMemoMap
*   const scope = yield* Effect.scope
*
*   const dbLayer = Layer.succeed(Database, {
*     query: Effect.fn("Database.query")((sql: string) => Effect.succeed("result"))
*   })
*   const context = yield* Layer.buildWithMemoMap(dbLayer, memoMap, scope)
*
*   return Context.get(context, Database)
* })
*
* const database = Effect.runSync(Effect.scoped(program))
* Effect.runSync(database.query("SELECT 1")) // => "result"
* ```
*
* @stability stable
* @category constructors
* @since 2.0.0
*/
const makeMemoMap = /*#__PURE__*/ sync$1(makeMemoMapUnsafe);
/**
* Constructs a child `MemoMap` effectfully, allowing it to reuse layers already
* memoized in the parent while isolating any new layer allocations to the child
* map.
*
* **When to use**
*
* Use when a layer build should inherit already memoized layers from an
* existing `MemoMap` while keeping newly memoized layers out of the parent map.
*
* **Details**
*
* Layers listed in the `fresh` option (since 4.2.0) are never looked up in the
* parent. Each is built again the first time the child uses it, then memoized
* in the child.
*
* @see {@link makeMemoMap} for creating a root memo map in an `Effect`
* @see {@link forkMemoMapUnsafe} for the synchronous constructor variant
* @see {@link buildWithMemoMap} for building layers with an explicit memo map
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
const forkMemoMap = (parent, options) => sync$1(() => forkMemoMapUnsafe(parent, options));
/**
* Context service for the current `MemoMap` used in layer construction.
*
* **When to use**
*
* Use when building custom layer operations that need to access the current
* memoization map from the fiber context.
*
* **Details**
*
* This service wraps a `MemoMap` as a `Context.Service`, making it available
* for dependency injection during layer construction.
*
* @see {@link MemoMap} the memoization map type wrapped by this service
*
* @stability stable
* @category services
* @since 3.13.0
*/
var CurrentMemoMap = class CurrentMemoMap extends (/*#__PURE__*/ Service()("effect/Layer/CurrentMemoMap")) {
	static forkOrCreate(self, options) {
		const current = getOrUndefined(self, CurrentMemoMap);
		return current ? forkMemoMapUnsafe(current, options) : makeMemoMapUnsafe();
	}
};
/**
* Builds a layer into an `Effect` value, using the specified `MemoMap` to memoize
* the layer construction.
*
* **Example** (Building layers with an explicit memo map)
*
* ```ts import.meta.vitest
* import { Context, Effect, Layer } from "effect"
*
* class Database extends Context.Service<Database, {
*   readonly query: (sql: string) => Effect.Effect<string>
* }>()("Database") {}
*
* class Logger extends Context.Service<Logger, {
*   readonly log: (msg: string) => Effect.Effect<void>
* }>()("Logger") {}
*
* const logs: Array<string> = []
*
* // Build layers with explicit memoization control
* const program = Effect.gen(function*() {
*   const memoMap = yield* Layer.makeMemoMap
*   const scope = yield* Effect.scope
*
*   // Build database layer with memoization
*   const dbLayer = Layer.succeed(Database, {
*     query: Effect.fn("Database.query")((sql: string) => Effect.succeed("result"))
*   })
*   const dbContext = yield* Layer.buildWithMemoMap(dbLayer, memoMap, scope)
*
*   // Build logger layer with same memoization (reuses memo if same layer)
*   const loggerLayer = Layer.succeed(Logger, {
*     log: Effect.fn("Logger.log")((msg: string) => Effect.sync(() => logs.push(msg)))
*   })
*   const loggerContext = yield* Layer.buildWithMemoMap(
*     loggerLayer,
*     memoMap,
*     scope
*   )
*
*   return {
*     database: Context.get(dbContext, Database),
*     logger: Context.get(loggerContext, Logger)
*   }
* })
*
* const services = Effect.runSync(Effect.scoped(program))
* Effect.runSync(services.logger.log("ready"))
* logs // => ["ready"]
* ```
*
* @stability stable
* @category destructors
* @since 2.0.0
*/
const buildWithMemoMap = /*#__PURE__*/ dual(3, (self, memoMap, scope) => provideService(map(suspend$1(() => self.build(memoMap, scope)), add(CurrentMemoMap, memoMap)), CurrentMemoMap, memoMap));
/**
* Builds a layer into a scoped value.
*
* **Example** (Building a layer into a context)
*
* ```ts import.meta.vitest
* import { Context, Effect, Layer } from "effect"
*
* class Database extends Context.Service<Database, {
*   readonly query: (sql: string) => Effect.Effect<string>
* }>()("Database") {}
*
* // Build a layer to get its services
* const program = Effect.gen(function*() {
*   const dbLayer = Layer.succeed(Database, {
*     query: Effect.fn("Database.query")((sql: string) => Effect.succeed("result"))
*   })
*
*   // Build the layer into Context - automatically manages scope and memoization
*   const context = yield* Layer.build(dbLayer)
*
*   // Extract the specific service from the built layer
*   const database = Context.get(context, Database)
*
*   return yield* database.query("SELECT * FROM users")
* })
*
* Effect.runSync(Effect.scoped(program)) // => "result"
* ```
*
* @stability stable
* @category destructors
* @since 2.0.0
*/
const build = (self) => withFiber((fiber) => buildWithMemoMap(self, CurrentMemoMap.forkOrCreate(fiber.context), getUnsafe(fiber.context, Scope)));
/**
* Builds a layer using an explicit scope.
*
* **When to use**
*
* Use to control the lifetime of layer resources with a scope supplied by the
* caller.
*
* **Details**
*
* Resources created by the layer are released when the supplied scope is
* closed, unless a resource extends its own scope.
*
* **Example** (Building a layer with an explicit scope)
*
* ```ts import.meta.vitest
* import { Context, Effect, Layer, Scope } from "effect"
*
* class Database extends Context.Service<Database, {
*   readonly query: (sql: string) => Effect.Effect<string>
* }>()("Database") {}
*
* const logs: Array<string> = []
*
* // Build a layer with explicit scope control
* const program = Effect.gen(function*() {
*   const scope = yield* Effect.scope
*
*   const dbLayer = Layer.effect(Database, Effect.gen(function*() {
*     logs.push("Initializing database...")
*     yield* Scope.addFinalizer(
*       scope,
*       Effect.sync(() => logs.push("Database closed"))
*     )
*     return { query: Effect.fn("Database.query")((sql: string) => Effect.succeed(`Result: ${sql}`)) }
*   }))
*
*   // Build with specific scope - resources tied to this scope
*   const context = yield* Layer.buildWithScope(dbLayer, scope)
*   const database = Context.get(context, Database)
*
*   return yield* database.query("SELECT * FROM users")
*   // Database will be closed when scope is closed
* })
*
* Effect.runSync(Effect.scoped(program)) // => "Result: SELECT * FROM users"
* logs // => ["Initializing database...", "Database closed"]
* ```
*
* @stability stable
* @category destructors
* @since 2.0.0
*/
const buildWithScope = /*#__PURE__*/ dual(2, (self, scope) => withFiber((fiber) => buildWithMemoMap(self, CurrentMemoMap.forkOrCreate(fiber.context), scope)));
/**
* Constructs a layer that provides a single service from an already available
* value.
*
* **When to use**
*
* Use when you need a `Layer` that provides a service from an already
* constructed implementation without effectful acquisition.
*
* **Example** (Creating a layer from a service implementation)
*
* ```ts import.meta.vitest
* import { Context, Effect, Layer } from "effect"
*
* class Database extends Context.Service<Database, {
*   readonly query: (sql: string) => Effect.Effect<string>
* }>()("Database") {}
*
* const DatabaseLayer = Layer.succeed(Database, {
*   query: Effect.fn("Database.query")((sql: string) => Effect.succeed(`Query result: ${sql}`))
* })
* const program = Database.use((database) => database.query("SELECT 1"))
* Effect.runSync(Effect.provide(program, DatabaseLayer)) // => "Query result: SELECT 1"
* ```
*
* @see {@link sync} for constructing layers from lazy values
*
* @stability stable
* @category constructors
* @since 2.0.0
*/
const succeed = function() {
	if (arguments.length === 1) return (resource) => succeedContext(make(arguments[0], resource));
	return succeedContext(make(arguments[0], arguments[1]));
};
/**
* Constructs a layer that provides all services in an already available
* `Context`.
*
* **When to use**
*
* Use when you need a `Layer` built from an existing `Context`, including when
* you need to provide multiple services at once.
*
* **Details**
*
* This is a more general version of `succeed` that allows you to provide
* multiple services at once through a `Context`.
*
* **Example** (Providing multiple services from a context)
*
* ```ts import.meta.vitest
* import { Context, Effect, Layer } from "effect"
*
* class Database extends Context.Service<Database, {
*   readonly query: (sql: string) => Effect.Effect<string>
* }>()("Database") {}
*
* class Logger extends Context.Service<Logger, {
*   readonly log: (msg: string) => Effect.Effect<void>
* }>()("Logger") {}
*
* const logs: Array<string> = []
* const context = Context.make(Database, {
*   query: Effect.fn("Database.query")((sql: string) => Effect.succeed("result"))
* }).pipe(
*   Context.add(Logger, {
*     log: (msg: string) => Effect.sync(() => logs.push(msg))
*   })
* )
*
* const layer = Layer.succeedContext(context)
* const program = Logger.use((logger) => logger.log("ready"))
* Effect.runSync(Effect.provide(program, layer))
* logs // => ["ready"]
* ```
*
* @see {@link succeed} for providing a single service from a value
*
* @stability stable
* @category constructors
* @since 2.0.0
*/
const succeedContext = (context) => fromBuildUnsafe(constant(succeed$1(context)));
/**
* An empty layer that provides no services, cannot fail, has no requirements,
* and performs no construction or finalization work.
*
* **When to use**
*
* Use as the no-op branch when conditionally composing layers.
*
* **Example** (Disabling optional lifecycle work)
*
* ```ts import.meta.vitest
* import { Context, Effect, Layer, Option } from "effect"
*
* const Service = Context.Service<string>("Service")
* const context = Effect.runSync(Effect.scoped(Layer.build(Layer.empty)))
* Context.getOption(context, Service) // => Option.none()
* ```
*
* @see {@link effectDiscard} for running an effect while providing no services
*
* @stability stable
* @category constructors
* @since 2.0.0
*/
const empty = /*#__PURE__*/ succeedContext(/*#__PURE__*/ empty$1());
/**
* Constructs a layer lazily that provides a single service.
*
* **When to use**
*
* Use when you need a `Layer` that provides one service whose value is created
* synchronously, but creation should be deferred until the layer is built.
*
* **Details**
*
* This is a lazy version of `succeed` where the service value is computed
* synchronously only when the layer is built.
*
* **Example** (Lazily providing a service)
*
* ```ts import.meta.vitest
* import { Context, Effect, Layer } from "effect"
*
* class Database extends Context.Service<Database, {
*   readonly query: (sql: string) => Effect.Effect<string>
* }>()("Database") {}
*
* const layer = Layer.sync(Database, () => ({
*   query: (sql: string) => Effect.succeed(`Query: ${sql}`)
* }))
* const program = Database.use((database) => database.query("SELECT 1"))
* Effect.runSync(Effect.provide(program, layer)) // => "Query: SELECT 1"
* ```
*
* @see {@link succeed} for constructing layers from static values
*
* @stability stable
* @category constructors
* @since 2.0.0
*/
const sync = function() {
	if (arguments.length === 1) return (evaluate) => syncContext(() => make(arguments[0], evaluate()));
	return syncContext(() => make(arguments[0], arguments[1]()));
};
/**
* Constructs a layer lazily that provides all services in a `Context`.
*
* **When to use**
*
* Use when you need a `Layer` that creates multiple services synchronously but
* defers that work until the layer is built.
*
* **Details**
*
* This is a lazy version of `succeedContext` where the `Context` is computed
* synchronously only when the layer is built.
*
* **Example** (Lazily providing a context)
*
* ```ts import.meta.vitest
* import { Context, Effect, Layer } from "effect"
*
* class Database extends Context.Service<Database, {
*   readonly query: (sql: string) => Effect.Effect<string>
* }>()("Database") {}
*
* const layer = Layer.syncContext(() =>
*   Context.make(Database, {
*     query: (sql: string) => Effect.succeed(`Query: ${sql}`)
*   })
* )
* const program = Database.use((database) => database.query("SELECT 1"))
* Effect.runSync(Effect.provide(program, layer)) // => "Query: SELECT 1"
* ```
*
* @see {@link sync} for lazily providing a single service
* @see {@link succeedContext} for providing an already available context
*
* @stability stable
* @category constructors
* @since 2.0.0
*/
const syncContext = (evaluate) => fromBuildMemo(constant(sync$1(evaluate)));
/**
* Constructs a layer from an effect that produces a single service.
*
* **When to use**
*
* Use when you need to construct a `Layer`-provided service with an `Effect`,
* dependencies, or scoped resource acquisition.
*
* **Details**
*
* This allows you to create a `Layer` from an `Effect` that produces a service.
* The `Effect` is executed in the scope of the layer, allowing for proper
* resource management.
*
* **Example** (Creating a layer from an effect)
*
* ```ts import.meta.vitest
* import { Context, Effect, Layer } from "effect"
*
* class Database extends Context.Service<Database, {
*   readonly query: (sql: string) => Effect.Effect<string>
* }>()("Database") {}
*
* const layer = Layer.effect(Database,
*   Effect.sync(() => ({
*     query: (sql: string) => Effect.succeed(`Query: ${sql}`)
*   }))
* )
* const program = Database.use((database) => database.query("SELECT 1"))
* Effect.runSync(Effect.provide(program, layer)) // => "Query: SELECT 1"
* ```
*
* @see {@link effectContext} for effectfully providing multiple services
* @see {@link effectDiscard} for running construction work without providing services
*
* @stability stable
* @category constructors
* @since 2.0.0
*/
const effect = function() {
	if (arguments.length === 1) return (effect) => effectImpl(arguments[0], effect);
	return effectImpl(arguments[0], arguments[1]);
};
const effectImpl = (service, effect) => effectContext(map(effect, (value) => make(service, value)));
/**
* Constructs a layer from an effect that produces all services in a `Context`.
*
* **When to use**
*
* Use when you need a `Layer` that effectfully constructs a `Context` with
* multiple services.
*
* **Details**
*
* This allows you to create a `Layer` from an effectful computation that
* returns multiple services. The `Effect` is executed in the scope of the
* layer.
*
* **Example** (Creating a layer from an effectful context)
*
* ```ts import.meta.vitest
* import { Context, Effect, Layer } from "effect"
*
* class Database extends Context.Service<
*   Database,
*   { readonly query: (sql: string) => Effect.Effect<string> }
* >()("Database") {}
*
* const layer = Layer.effectContext(
*   Effect.succeed(Context.make(Database, {
*     query: (sql: string) => Effect.succeed(`Query: ${sql}`)
*   }))
* )
* const program = Database.use((database) => database.query("SELECT 1"))
* Effect.runSync(Effect.provide(program, layer)) // => "Query: SELECT 1"
* ```
*
* @see {@link effect} for effectfully providing a single service
*
* @stability stable
* @category constructors
* @since 2.0.0
*/
const effectContext = (effect) => fromBuildMemo((_, scope) => provide$1(effect, scope));
/**
* Constructs a layer from an effect, discarding its value and providing no
* services.
*
* **When to use**
*
* Use when layer construction should run an Effect for its side effects while providing no
* services.
*
* **Example** (Running an effect during layer construction)
*
* ```ts import.meta.vitest
* import { Effect, Layer } from "effect"
*
* const logs: Array<string> = []
* const initLayer = Layer.effectDiscard(
*   Effect.sync(() => {
*     logs.push("Initializing application...")
*   })
* )
* Effect.runSync(Effect.scoped(Layer.build(initLayer)))
* logs // => ["Initializing application..."]
* ```
*
* @see {@link empty} for a no-op layer that performs no construction work
*
* @stability stable
* @category constructors
* @since 2.0.0
*/
const effectDiscard = (effect) => effectContext(as(effect, empty$1()));
/**
* Constructs a layer lazily using the specified factory.
*
* **Details**
*
* The factory is evaluated only when the suspended layer is first built, and
* the result is memoized with normal layer sharing semantics.
*
* **Example** (Choosing a layer lazily)
*
* ```ts import.meta.vitest
* import { Context, Effect, Layer } from "effect"
*
* class Config extends Context.Service<Config, string>()("Config") {}
*
* const useProd = true
*
* const layer = Layer.suspend(() =>
*   useProd
*     ? Layer.succeed(Config, "https://api.example.com")
*     : Layer.succeed(Config, "http://localhost:3000")
* )
* Effect.runSync(Effect.provide(Config, layer)) // => "https://api.example.com"
* ```
*
* @stability stable
* @category constructors
* @since 2.0.0
*/
const suspend = (evaluate) => fromBuildMemo((memoMap, scope) => suspend$1(() => evaluate().build(memoMap, scope)));
const unwrapKey = /*#__PURE__*/ Service("effect/Layer/unwrap");
/**
* Unwraps a `Layer` from an `Effect`, flattening the nested structure.
*
* **When to use**
*
* Use when you have an `Effect` that produces a `Layer` and you want to
* use that layer directly.
*
* **Details**
*
* The resulting Layer will have the combined error and dependency types from
* both the outer Effect and the inner Layer.
*
* **Example** (Unwrapping an effectful layer)
*
* ```ts import.meta.vitest
* import { Context, Effect, Layer } from "effect"
*
* class Database extends Context.Service<Database, {
*   readonly query: (sql: string) => Effect.Effect<string>
* }>()("Database") {}
*
* const layerEffect = Effect.succeed(
*   Layer.succeed(Database, { query: Effect.fn("Database.query")((sql: string) => Effect.succeed("result")) })
* )
*
* const unwrappedLayer = Layer.unwrap(layerEffect)
* const program = Database.use((database) => database.query("SELECT 1"))
* Effect.runSync(Effect.provide(program, unwrappedLayer)) // => "result"
* ```
*
* @stability stable
* @category converting
* @since 4.0.0
*/
const unwrap = (self) => flatMap(effect(unwrapKey)(self), get(unwrapKey));
const mergeAllEffect = (layers, memoMap, scope) => {
	const parentScope = forkUnsafe(scope, "parallel");
	return forEach(layers, (layer) => layer.build(memoMap, forkUnsafe(parentScope, "sequential")), { concurrency: layers.length }).pipe(map((context) => mergeAll$1(...context)));
};
/**
* Combines all the provided layers concurrently, creating a new layer with
* merged input, error, and output types.
*
* **When to use**
*
* Use when you need to combine multiple independent layers.
*
* **Details**
*
* All layers are built concurrently, and their outputs are merged into a single layer.
*
* If multiple merged layers depend on the same layer value, that dependency is
* shared by default. Reuse a named layer value when you want services to share
* the same resource, such as one database pool.
*
* **Example** (Merging independent layers)
*
* ```ts import.meta.vitest
* import { Context, Effect, Layer } from "effect"
*
* class Database extends Context.Service<Database, {
*   readonly query: (sql: string) => Effect.Effect<string>
* }>()("Database") {}
*
* class Logger extends Context.Service<Logger, {
*   readonly log: (msg: string) => Effect.Effect<void>
* }>()("Logger") {}
*
* const dbLayer = Layer.succeed(Database, {
*   query: Effect.fn("Database.query")((sql: string) => Effect.succeed("result"))
* })
* const logs: Array<string> = []
* const loggerLayer = Layer.succeed(Logger, {
*   log: Effect.fn("Logger.log")((msg: string) => Effect.sync(() => logs.push(msg)))
* })
*
* const mergedLayer = Layer.mergeAll(dbLayer, loggerLayer)
* const program = Logger.use((logger) => logger.log("ready"))
* Effect.runSync(Effect.provide(program, mergedLayer))
* logs // => ["ready"]
* ```
*
* @see {@link merge} for merging one layer with another layer or array
*
* @stability stable
* @category zipping
* @since 2.0.0
*/
const mergeAll = (...layers) => fromBuildMemo((memoMap, scope) => mergeAllEffect(layers, memoMap, scope));
/**
* Merges this layer with another layer concurrently, producing a new layer with
* combined input, error, and output types.
*
* **When to use**
*
* Use to combine an existing `Layer` with another `Layer` or an array of
* layers while preserving pipeline style.
*
* **Details**
*
* This is a binary version of `mergeAll` that merges exactly two layers or one
* layer with an array of layers. The layers are built concurrently and their
* outputs are combined.
*
* **Example** (Merging two layers)
*
* ```ts import.meta.vitest
* import { Context, Effect, Layer } from "effect"
*
* class Database extends Context.Service<Database, {
*   readonly query: (sql: string) => Effect.Effect<string>
* }>()("Database") {}
*
* class Logger extends Context.Service<Logger, {
*   readonly log: (msg: string) => Effect.Effect<void>
* }>()("Logger") {}
*
* const dbLayer = Layer.succeed(Database, {
*   query: Effect.fn("Database.query")((sql: string) => Effect.succeed("result"))
* })
* const loggerLayer = Layer.succeed(Logger, {
*   log: Effect.fn("Logger.log")((_msg: string) => Effect.void)
* })
*
* const mergedLayer = Layer.merge(dbLayer, loggerLayer)
* const program = Database.use((database) => database.query("SELECT 1"))
* Effect.runSync(Effect.provide(program, mergedLayer)) // => "result"
* ```
*
* @see {@link mergeAll} for merging several layers at once
*
* @stability stable
* @category zipping
* @since 2.0.0
*/
const merge = /*#__PURE__*/ dual(2, (self, that) => mergeAll(self, ...Array.isArray(that) ? that : [that]));
const provideWith = (self, that, f) => fromBuildMemo((memoMap, scope) => flatMap$1(Array.isArray(that) ? mergeAllEffect(that, memoMap, scope) : that.build(memoMap, scope), (context) => self.build(memoMap, scope).pipe(provideContext(context), map((merged) => f(merged, context)))));
/**
* Feeds the output services of the dependency layer into the requirements of
* this layer, returning a layer that only provides the services from this layer.
*
* **When to use**
*
* Use when you need to hide an implementation dependency layer from callers.
*
* **Details**
*
* In `serviceLayer.pipe(Layer.provide(dependencyLayer))`, the dependency layer is
* built first and is used to satisfy the requirements of `serviceLayer`.
*
* **Example** (Providing layer dependencies)
*
* ```ts import.meta.vitest
* import { Context, Effect, Layer } from "effect"
*
* class Database extends Context.Service<Database, {
*   readonly query: (sql: string) => Effect.Effect<string>
* }>()("Database") {}
*
* class UserService extends Context.Service<UserService, {
*   readonly getUser: (id: string) => Effect.Effect<{
*     id: string
*     name: string
*   }>
* }>()("UserService") {}
*
* class Logger extends Context.Service<Logger, {
*   readonly log: (msg: string) => Effect.Effect<void>
* }>()("Logger") {}
*
* // Create dependency layers
* const databaseLayer = Layer.succeed(Database, {
*   query: Effect.fn("Database.query")((sql: string) => Effect.succeed(`DB: ${sql}`))
* })
*
* const logs: Array<string> = []
* const loggerLayer = Layer.succeed(Logger, {
*   log: Effect.fn("Logger.log")((msg: string) => Effect.sync(() => logs.push(`[LOG] ${msg}`)))
* })
*
* // UserService depends on Database and Logger
* const userServiceLayer = Layer.effect(UserService, Effect.gen(function*() {
*   const database = yield* Database
*   const logger = yield* Logger
*
*   return {
*     getUser: Effect.fn("UserService.getUser")(function*(id: string) {
*         yield* logger.log(`Looking up user ${id}`)
*         const result = yield* database.query(
*           `SELECT * FROM users WHERE id = ${id}`
*         )
*         return { id, name: result }
*       })
*   }
* }))
*
* // Provide dependencies to UserService layer
* const userServiceWithDependencies = userServiceLayer.pipe(
*   Layer.provide(Layer.mergeAll(databaseLayer, loggerLayer))
* )
*
* // Now UserService layer has no dependencies
* const program = Effect.gen(function*() {
*   const userService = yield* UserService
*   return yield* userService.getUser("123")
* }).pipe(
*   Effect.provide(userServiceWithDependencies)
* )
* Effect.runSync(program) // => { id: "123", name: "DB: SELECT * FROM users WHERE id = 123" }
* logs // => ["[LOG] Looking up user 123"]
* ```
*
* @see {@link provideMerge} for retaining the dependency services
*
* @stability stable
* @category providing services
* @since 2.0.0
*/
const provide = /*#__PURE__*/ dual(2, (self, that) => provideWith(self, that, identity));
/**
* Feeds the output services of the dependency layer into the requirements of
* this layer, returning a layer that provides both sets of services.
*
* **When to use**
*
* Use when you need to compose `Layer`s while keeping both the constructed
* service and the dependency used to build it available.
*
* **Details**
*
* Prefer {@link provide} when the dependency should stay private.
*
* **Example** (Providing dependencies while retaining services)
*
* ```ts import.meta.vitest
* import { Context, Effect, Layer } from "effect"
*
* class Database extends Context.Service<Database, {
*   readonly query: (sql: string) => Effect.Effect<string>
* }>()("Database") {}
*
* class Logger extends Context.Service<Logger, {
*   readonly log: (msg: string) => Effect.Effect<void>
* }>()("Logger") {}
*
* class UserService extends Context.Service<UserService, {
*   readonly getUser: (id: string) => Effect.Effect<{
*     id: string
*     name: string
*   }>
* }>()("UserService") {}
*
* // Create dependency layers
* const databaseLayer = Layer.succeed(Database, {
*   query: Effect.fn("Database.query")((sql: string) => Effect.succeed(`DB: ${sql}`))
* })
*
* const logs: Array<string> = []
* const loggerLayer = Layer.succeed(Logger, {
*   log: Effect.fn("Logger.log")((msg: string) => Effect.sync(() => logs.push(`[LOG] ${msg}`)))
* })
*
* // UserService depends on Database and Logger
* const userServiceLayer = Layer.effect(UserService, Effect.gen(function*() {
*   const database = yield* Database
*   const logger = yield* Logger
*
*   return {
*     getUser: Effect.fn("UserService.getUser")(function*(id: string) {
*         yield* logger.log(`Looking up user ${id}`)
*         const result = yield* database.query(
*           `SELECT * FROM users WHERE id = ${id}`
*         )
*         return { id, name: result }
*       })
*   }
* }))
*
* // Provide dependencies and merge all services together
* const allServicesLayer = userServiceLayer.pipe(
*   Layer.provideMerge(Layer.mergeAll(databaseLayer, loggerLayer))
* )
*
* // Now the resulting layer provides UserService, Database, AND Logger
* const program = Effect.gen(function*() {
*   const userService = yield* UserService
*   const logger = yield* Logger // Still available!
*   const database = yield* Database // Still available!
*
*   const user = yield* userService.getUser("123")
*   yield* logger.log(`Found user: ${user.name}`)
*
*   return user
* }).pipe(
*   Effect.provide(allServicesLayer)
* )
* Effect.runSync(program) // => { id: "123", name: "DB: SELECT * FROM users WHERE id = 123" }
* logs // => ["[LOG] Looking up user 123", "[LOG] Found user: DB: SELECT * FROM users WHERE id = 123"]
* ```
*
* @see {@link provide} for keeping dependency services private
*
* @stability stable
* @category providing services
* @since 2.0.0
*/
const provideMerge = /*#__PURE__*/ dual(2, (self, that) => provideWith(self, that, (self, that) => merge$1(that, self)));
/**
* Constructs a layer dynamically based on the output of this layer.
*
* **Example** (Creating services from layer output)
*
* ```ts import.meta.vitest
* import { Context, Effect, Layer } from "effect"
*
* class Config extends Context.Service<Config, {
*   readonly dbUrl: string
*   readonly logLevel: string
* }>()("Config") {}
*
* class Database extends Context.Service<Database, {
*   readonly query: (sql: string) => Effect.Effect<string>
* }>()("Database") {}
*
* class Logger extends Context.Service<Logger, {
*   readonly log: (msg: string) => Effect.Effect<void>
* }>()("Logger") {}
*
* const logs: Array<string> = []
*
* // Base config layer
* const configLayer = Layer.succeed(Config, {
*   dbUrl: "postgres://localhost:5432/mydb",
*   logLevel: "debug"
* })
*
* // Dynamically create services based on config
* const dynamicServiceLayer = configLayer.pipe(
*   Layer.flatMap((context) => {
*     const config = Context.get(context, Config)
*
*     // Create database layer based on config
*     const dbLayer = Layer.succeed(Database, {
*       query: Effect.fn("Database.query")((sql: string) =>
*         Effect.succeed(
*           `Querying ${config.dbUrl}: ${sql}`
*         ))
*     })
*
*     // Create logger layer based on config
*     const loggerLayer = Layer.succeed(Logger, {
*       log: Effect.fn("Logger.log")((msg: string) =>
*         config.logLevel === "debug"
*           ? Effect.sync(() => logs.push(`[DEBUG] ${msg}`))
*           : Effect.sync(() => logs.push(msg))
*       )
*     })
*
*     // Return combined layer
*     return Layer.mergeAll(dbLayer, loggerLayer)
*   })
* )
*
* // Use the dynamic services
* const program = Effect.gen(function*() {
*   const database = yield* Database
*   const logger = yield* Logger
*
*   yield* logger.log("Starting database query")
*   const result = yield* database.query("SELECT * FROM users")
*
*   return result
* }).pipe(
*   Effect.provide(dynamicServiceLayer)
* )
* Effect.runSync(program) // => "Querying postgres://localhost:5432/mydb: SELECT * FROM users"
* logs // => ["[DEBUG] Starting database query"]
* ```
*
* @stability stable
* @category sequencing
* @since 2.0.0
*/
const flatMap = /*#__PURE__*/ dual(2, (self, f) => fromBuild((memoMap, scope) => flatMap$1(self.build(memoMap, scope), (context) => f(context).build(memoMap, scope))));
/**
* Performs the specified effect if this layer succeeds.
*
* **When to use**
*
* Use to run an effectful observation after a layer has been built
* successfully, such as logging or metrics, without changing the services the
* layer provides.
*
* **Details**
*
* The callback receives the services produced by this layer. Its result is
* discarded, and the original layer output is preserved.
*
* @see {@link tapError} for running an effect when layer construction fails with a typed error
* @see {@link tapCause} for running an effect when layer construction fails with any cause
*
* @stability stable
* @category sequencing
* @since 2.0.0
*/
const tap = /*#__PURE__*/ dual(2, (self, f) => fromBuild((memoMap, scope) => flatMap$1(self.build(memoMap, scope), (context) => provide$1(as(f(context), context), scope))));
/**
* Performs the specified effect if this layer fails.
*
* **When to use**
*
* Use to run logging, metrics, or other effects when layer construction fails
* while preserving the original typed error.
*
* **Details**
*
* The callback receives the typed error. If the callback succeeds, the layer
* still fails with the original error; if the callback fails, that failure is
* added to the layer's error type.
*
* @see {@link tap} for running an effect when layer construction succeeds
* @see {@link tapCause} for inspecting the full failure cause, including defects and interruption
*
* @stability stable
* @category sequencing
* @since 2.0.0
*/
const tapError = /*#__PURE__*/ dual(2, (self, f) => fromBuild((memoMap, scope) => catch_$1(self.build(memoMap, scope), (error) => provide$1(andThen(f(error), fail(error)), scope))));
/**
* Performs the specified effect when this layer fails with any cause.
*
* **When to use**
*
* Use to run diagnostics or reporting when layer construction fails and the
* full `Cause` is needed.
*
* **Details**
*
* The callback receives the layer's `Cause`, so it can inspect typed errors,
* defects, and interruption information. If the callback succeeds, the layer
* fails again with the original cause; if the callback fails, that failure is
* added to the layer's error type.
*
* @see {@link tapError} for observing only typed layer construction errors
* @see {@link catchCause} for recovering from a layer construction failure by switching to another layer
*
* @stability stable
* @category sequencing
* @since 4.0.0
*/
const tapCause = /*#__PURE__*/ dual(2, (self, f) => fromBuild((memoMap, scope) => catchCause$1(self.build(memoMap, scope), (cause) => provide$1(andThen(f(cause), failCause(cause)), scope))));
/**
* Converts layer construction failures into defects, removing them from the
* layer's error type.
*
* **Details**
*
* Use this only when failures should be treated as unrecoverable defects rather
* than typed errors that callers can handle.
*
* **Example** (Converting layer failures to defects)
*
* ```ts import.meta.vitest
* import { Context, Data, Effect, Exit, Layer } from "effect"
*
* class DatabaseError extends Data.TaggedError("DatabaseError")<{
*   message: string
* }> {}
*
* class Database extends Context.Service<Database, {
*   readonly query: (sql: string) => Effect.Effect<string>
* }>()("Database") {}
*
* // Layer that can fail during construction
* const error = new DatabaseError({ message: "Connection failed" })
* const flakyDatabaseLayer = Layer.effect(
*   Database,
*   Effect.fail(error)
* )
*
* // Convert failures to fiber death - removes error from type
* const reliableDatabaseLayer = flakyDatabaseLayer.pipe(Layer.orDie)
*
* // Now the layer type is Layer<Database, never, never> - no error in type
* const program = Effect.gen(function*() {
*   const database = yield* Database
*   return yield* database.query("SELECT * FROM users")
* }).pipe(
*   Effect.provide(reliableDatabaseLayer)
* )
*
* Effect.runSync(Effect.exit(program)) // => Exit.die(error)
* ```
*
* @stability stable
* @category error handling
* @since 2.0.0
*/
const orDie = (self) => fromBuildUnsafe((memoMap, scope) => orDie$1(self.build(memoMap, scope)));
const catch_ = /*#__PURE__*/ dual(2, (self, onError) => fromBuildUnsafe((memoMap, scope) => catch_$1(self.build(memoMap, scope), (e) => onError(e).build(memoMap, scope))));
/**
* Recovers from specific tagged errors.
*
* **When to use**
*
* Use when only some tagged `Layer` construction errors should be recovered.
*
* **Example** (Recovering from tagged layer errors)
*
* ```ts import.meta.vitest
* import { Context, Data, Effect, Layer } from "effect"
*
* class ConfigError extends Data.TaggedError("ConfigError") {}
*
* class Config extends Context.Service<Config, {
*   readonly apiUrl: string
* }>()("Config") {}
*
* const configLayer = Layer.effect(Config, Effect.fail(new ConfigError()))
*
* const fallbackLayer = Layer.succeed(Config, { apiUrl: "http://localhost" })
*
* const recovered = configLayer.pipe(
*   Layer.catchTag("ConfigError", () => fallbackLayer)
* )
* const program = Config.useSync((config) => config.apiUrl)
* Effect.runSync(Effect.provide(program, recovered)) // => "http://localhost"
* ```
*
* @see {@link catchCause} for recovering with access to the full cause
*
* @stability stable
* @category error handling
* @since 4.0.0
*/
const catchTag = /*#__PURE__*/ dual(3, (self, k, f) => fromBuildUnsafe((memoMap, scope) => catchTag$1(self.build(memoMap, scope), k, (error) => f(error).build(memoMap, scope))));
/**
* Recovers from any failure cause by switching to another layer.
*
* **When to use**
*
* Use when you need `Layer` recovery to inspect more than the typed error,
* such as defects or interruption information.
*
* **Details**
*
* The handler receives the full `Cause` of the failed layer, including typed
* errors, unexpected defects, and interruption information, and returns the
* fallback layer to build instead. Finalizers for resources acquired by the
* failed layer are still run before the fallback layer is acquired.
*
* **Example** (Recovering from layer failures by cause)
*
* ```ts import.meta.vitest
* import { Context, Data, Effect, Layer } from "effect"
*
* class DatabaseError extends Data.TaggedError("DatabaseError")<{
*   message: string
* }> {}
*
* class Database extends Context.Service<Database, {
*   readonly query: (sql: string) => Effect.Effect<string>
* }>()("Database") {}
*
* const primaryDatabaseLayer = Layer.effect(Database,
*   Effect.fail(new DatabaseError({ message: "Primary DB unreachable" }))
* )
*
* const databaseWithFallback = primaryDatabaseLayer.pipe(
*   Layer.catchCause(() => {
*     return Layer.succeed(Database, {
*       query: Effect.fn("Database.query")((sql: string) => Effect.succeed(`Memory: ${sql}`))
*     })
*   })
* )
*
* const program = Effect.gen(function*() {
*   const database = yield* Database
*   return yield* database.query("SELECT * FROM users")
* }).pipe(
*   Effect.provide(databaseWithFallback)
* )
*
* await Effect.runPromise(program) // => "Memory: SELECT * FROM users"
* ```
*
* @see {@link catchTag} for recovering from specific tagged errors
*
* @stability stable
* @category error handling
* @since 4.0.0
*/
const catchCause = /*#__PURE__*/ dual(2, (self, onError) => fromBuildUnsafe((memoMap, scope) => catchCause$1(self.build(memoMap, scope), (cause) => onError(cause).build(memoMap, scope))));
/**
* Updates a service in the context with a new implementation.
*
* **When to use**
*
* Use to adapt or extend a service's behavior during the creation of a
* layer.
*
* **Details**
*
* This function modifies the existing implementation of a service in the
* context. It retrieves the current service, applies the provided
* transformation function `f`, and replaces the old service with the
* transformed one.
*
* @stability stable
* @category providing services
* @since 3.13.0
*/
const updateService = /*#__PURE__*/ dual(3, (layer, service, f) => provide(layer, effect(service, map(service, f))));
/**
* Creates a fresh version of this layer that will not be shared.
*
* **When to use**
*
* Use when you need two parts of an application to receive separate instances
* of a resource, such as two independent client sessions.
*
* **Gotchas**
*
* Do not use it just to work around confusing composition. By default, sharing
* the same layer value is usually the desired behavior.
*
* **Example** (Creating non-shared layer instances)
*
* ```ts import.meta.vitest
* import { Context, Effect, Layer, Ref } from "effect"
*
* class Counter extends Context.Service<Counter, {
*   readonly id: number
* }>()("Counter") {}
*
* class Left extends Context.Service<Left, {
*   readonly counterId: number
* }>()("Left") {}
*
* class Right extends Context.Service<Right, {
*   readonly counterId: number
* }>()("Right") {}
*
* const leftLayer = Layer.effect(Left, Effect.gen(function*() {
*   const counter = yield* Counter
*   return { counterId: counter.id }
* }))
*
* const rightLayer = Layer.effect(Right, Effect.gen(function*() {
*   const counter = yield* Counter
*   return { counterId: counter.id }
* }))
*
* const compareIds = Effect.gen(function*() {
*   const left = yield* Left
*   const right = yield* Right
*   return left.counterId === right.counterId
* })
*
* const program = Effect.gen(function*() {
*   const nextId = yield* Ref.make(0)
*
*   const counterLayer = Layer.effect(Counter, Effect.gen(function*() {
*     const id = yield* Ref.updateAndGet(nextId, (n) => n + 1)
*     return { id }
*   }))
*
*   const shared = Layer.merge(
*     Layer.provide(leftLayer, counterLayer),
*     Layer.provide(rightLayer, counterLayer)
*   )
*
*   const sharedResult = yield* Effect.provide(compareIds, shared)
*
*   const freshCounterLayer = Layer.fresh(counterLayer)
*   const fresh = Layer.merge(
*     Layer.provide(leftLayer, freshCounterLayer),
*     Layer.provide(rightLayer, freshCounterLayer)
*   )
*
*   const freshResult = yield* Effect.provide(compareIds, fresh)
*
*   return { shared: sharedResult, fresh: freshResult }
* })
*
* await Effect.runPromise(program) // => { shared: true, fresh: false }
* ```
*
* @stability stable
* @category layers
* @since 2.0.0
*/
const fresh = (self) => fromBuildUnsafe((_, scope) => self.build(makeMemoMapUnsafe(), scope));
/**
* Builds this layer and keeps it alive until the returned effect is interrupted.
*
* **When to use**
*
* Use when you model your entire application as a layer, such as an HTTP
* server.
*
* **Details**
*
* When the returned effect is interrupted, the layer scope is closed and all
* finalizers registered during layer acquisition are run.
*
* **Example** (Launching an application layer)
*
* ```ts import.meta.vitest
* import { Context, Deferred, Effect, Fiber, Layer, Ref } from "effect"
*
* class HttpServer extends Context.Service<HttpServer, {
*   readonly port: number
* }>()("HttpServer") {}
*
* const program = Effect.gen(function*() {
*   const events = yield* Ref.make<Array<string>>([])
*   const started = yield* Deferred.make<void>()
*
*   const serverLayer = Layer.effect(HttpServer, Effect.gen(function*() {
*     yield* Ref.update(events, (events) => [...events, "Starting HTTP server..."])
*     yield* Deferred.succeed(started, undefined)
*     return { port: 3000 }
*   }))
*
*   const fiber = yield* Effect.forkChild(Layer.launch(serverLayer))
*   yield* Deferred.await(started)
*   yield* Fiber.interrupt(fiber)
*   return yield* Ref.get(events)
* })
*
* await Effect.runPromise(program) // => ["Starting HTTP server..."]
* ```
*
* @stability stable
* @category converting
* @since 2.0.0
*/
const launch = (self) => scoped(andThen(build(self), never));
/**
* Creates a mock layer for testing purposes. You can provide a partial
* implementation of the service. Any missing members that are `Effect`s,
* `Stream`s, `Channel`s, or functions returning them will fail with an
* unimplemented defect when used.
*
* **Details**
*
* Missing members are represented by a value that can be used as an `Effect`,
* `Stream`, `Channel`, or as a function returning an `Effect`. This lets the
* mock preserve the shape of common service methods while still failing loudly
* when an unimplemented member is exercised.
*
* **Example** (Mocking services for tests)
*
* ```ts import.meta.vitest
* import { Context, Effect, Layer } from "effect"
*
* class UserService extends Context.Service<UserService, {
*   readonly config: { apiUrl: string }
*   readonly getUser: (
*     id: string
*   ) => Effect.Effect<{ id: string; name: string }, Error>
*   readonly deleteUser: (id: string) => Effect.Effect<void, Error>
*   readonly updateUser: (
*     id: string,
*     data: object
*   ) => Effect.Effect<{ id: string; name: string }, Error>
* }>()("UserService") {}
*
* // Create a partial mock - only implement what you need for testing
* const testUserLayer = Layer.mock(UserService, {
*   config: { apiUrl: "https://test-api.com" }, // Required - non-Effect property
*   getUser: (id: string) => Effect.succeed({ id, name: "Test User" }) // Mock implementation
*   // deleteUser and updateUser are omitted - will throw UnimplementedError if called
* })
*
* // Use in tests
* const testProgram = Effect.gen(function*() {
*   const userService = yield* UserService
*
*   // This works - we provided an implementation
*   const user = yield* userService.getUser("123")
*
*   // This would throw - we didn't implement deleteUser
*   // yield* userService.deleteUser("123") // UnimplementedError
*
*   return user.name
* }).pipe(
*   Effect.provide(testUserLayer)
* )
* Effect.runSync(testProgram) // => "Test User"
* ```
*
* @stability stable
* @category testing
* @since 3.17.0
*/
const mock = function() {
	if (arguments.length === 1) return (implementation) => mockImpl(arguments[0], implementation);
	return mockImpl(arguments[0], arguments[1]);
};
const mockImpl = (service, implementation) => succeed(service)(new Proxy({ ...implementation }, {
	get(target, prop, _receiver) {
		if (prop in target) return target[prop];
		const prevLimit = getStackTraceLimit();
		setStackTraceLimit(2);
		const error = /* @__PURE__ */ new Error(`${service.key}: Unimplemented method "${prop.toString()}"`);
		setStackTraceLimit(prevLimit);
		error.name = "UnimplementedError";
		return makeUnimplemented(error);
	},
	has: constTrue
}));
const makeUnimplemented = (error) => {
	const dead = Object.assign(die(error), {
		[StreamTypeId]: StreamTypeId,
		channel: {
			[ChannelTypeId]: ChannelTypeId,
			transform: () => succeed$1(dead),
			pipe() {
				return pipeArguments(this, arguments);
			}
		},
		[ChannelTypeId]: ChannelTypeId,
		transform: () => succeed$1(dead)
	});
	function unimplemented() {
		return dead;
	}
	Object.assign(unimplemented, dead);
	Object.setPrototypeOf(unimplemented, Object.getPrototypeOf(dead));
	return unimplemented;
};
const StreamTypeId = "~effect/Stream";
const ChannelTypeId = "~effect/Channel";
/**
* Ensures that a layer's success type extends a given type `ROut`.
*
* **Details**
*
* This function provides compile-time type checking to ensure that the success
* value of a layer conforms to a specific type constraint.
*
* **Example** (Constraining layer success types)
*
* ```ts import.meta.vitest
* import { Context, Layer } from "effect"
*
* const NumberService = Context.Service<number>("Number")
* const numberLayer = Layer.succeed(NumberService, 42)
*
* // Define a constraint that the success type must be a number
* const satisfiesNumber = Layer.satisfiesSuccessType<number>()
*
* // This works - Layer<42, never, never> extends Layer<number, never, never>
* const validLayer = satisfiesNumber(numberLayer)
* ```
*
* @stability stable
* @category utility types
* @since 4.0.0
*/
const satisfiesSuccessType = () => (layer) => layer;
/**
* Ensures that a layer's error type extends a given type `E`.
*
* **Details**
*
* This function provides compile-time type checking to ensure that the error
* type of a layer conforms to a specific type constraint.
*
* **Example** (Constraining layer error types)
*
* ```ts import.meta.vitest
* import { Effect, Layer } from "effect"
*
* const typeErrorLayer = Layer.effectDiscard(Effect.fail(new TypeError("boom")))
*
* // Define a constraint that the error type must be an Error
* const satisfiesError = Layer.satisfiesErrorType<Error>()
*
* // This works - Layer<never, TypeError, never> extends Layer<never, Error, never>
* const validLayer = satisfiesError(typeErrorLayer)
* ```
*
* @stability stable
* @category utility types
* @since 4.0.0
*/
const satisfiesErrorType = () => (layer) => layer;
/**
* Ensures that a layer's requirements type extends a given type `R`.
*
* **Details**
*
* This function provides compile-time type checking to ensure that the
* requirements type of a layer conforms to a specific type constraint.
*
* **Example** (Constraining layer service requirements)
*
* ```ts import.meta.vitest
* import { Context, Effect, Layer } from "effect"
*
* const NumberService = Context.Service<number>("Number")
* const numberLayer = Layer.effectDiscard(Effect.asVoid(NumberService))
*
* // Define a constraint that the service requirements must be numbers
* const satisfiesNumber = Layer.satisfiesServicesType<number>()
*
* // This works - Layer<never, never, 42> extends Layer<never, never, number>
* const validLayer = satisfiesNumber(numberLayer)
* ```
*
* @stability stable
* @category utility types
* @since 4.0.0
*/
const satisfiesServicesType = () => (layer) => layer;
/**
* Constructs a new `Layer` which creates a span and registers it as the current
* parent span.
*
* **Details**
*
* This allows you to create a traced scope for layer construction, making all
* operations within the layer constructor part of the same trace span. The span
* is automatically ended when the layer's scope is closed. If `onEnd` is
* provided, it receives the span and the layer scope's exit value when the span
* ends.
*
* **Example** (Tracing layer construction with a span)
*
* ```ts import.meta.vitest
* import { Context, Effect, Layer } from "effect"
* import type { Tracer } from "effect"
*
* class Database extends Context.Service<Database, {
*   readonly query: (sql: string) => Effect.Effect<string>
* }>()("Database") {}
*
* const logs: Array<string> = []
*
* // Create a traced layer - all operations performed during construction of
* // the `Database` service are part of the "database-init" span
* const databaseLayer = Layer.effect(Database, Effect.gen(function*() {
*   // These operations are traced under "database-init" span
*   logs.push("Connecting to database")
*   logs.push("Database connected")
*
*   const parentSpan = yield* Effect.currentParentSpan
*   logs.push((parentSpan as Tracer.Span).name)
*
*   return {
*     query: Effect.fn("Database.query")((sql: string) => Effect.succeed(`Result: ${sql}`))
*   }
* })).pipe(Layer.provide(Layer.span("database-init", {
*   onEnd: (span, exit) =>
*     Effect.sync(() => logs.push(`Span ${span.name} ended with: ${exit._tag}`))
* })))
*
* const program = Database.use((database) => database.query("SELECT 1"))
* Effect.runSync(Effect.provide(program, databaseLayer)) // => "Result: SELECT 1"
* logs // => ["Connecting to database", "Database connected", "database-init", "Span database-init ended with: Success"]
* ```
*
* @stability stable
* @category tracing
* @since 2.0.0
*/
const span = (name, options) => {
	options = addSpanStackTrace(options);
	return effect(ParentSpan, options?.onEnd ? tap$1(makeSpanScoped(name, options), (span) => addFinalizer((exit) => options.onEnd(span, exit))) : makeSpanScoped(name, options));
};
/**
* Constructs a layer that provides an existing span as the current parent span.
*
* **Details**
*
* The supplied span is made available through `Tracer.ParentSpan` for layers
* that are built with this layer. This API does not create, end, or close the
* span; the caller remains responsible for the span's lifetime.
*
* **Example** (Referencing an existing parent span)
*
* ```ts import.meta.vitest
* import { Context, Effect, Layer, Tracer } from "effect"
*
* class Database extends Context.Service<Database, {
*   readonly spanId: string
*   readonly query: (sql: string) => Effect.Effect<string>
* }>()("Database") {}
*
* // Create a layer that uses an existing span as parent
* const databaseLayer = Layer.effect(
*   Database,
*   Effect.gen(function*() {
*     const parentSpan = yield* Effect.currentParentSpan
*
*     return {
*       spanId: parentSpan.spanId,
*       query: Effect.fn("Database.query")((sql: string) => Effect.succeed(`Result: ${sql}`))
*     }
*   })
* ).pipe(Layer.provide(Layer.parentSpan(Tracer.externalSpan({
*   spanId: "42",
*   traceId: "000"
* }))))
* const program = Database.use((database) =>
*   Effect.map(database.query("SELECT 1"), (result) => ({ spanId: database.spanId, result })))
* Effect.runSync(Effect.provide(program, databaseLayer)) // => { spanId: "42", result: "Result: SELECT 1" }
* ```
*
* @stability stable
* @category tracing
* @since 2.0.0
*/
const parentSpan = (span) => succeedContext(ParentSpan.context(span));
/**
* Wraps a `Layer` with a new tracing span, making all operations in the layer
* constructor part of the named trace span.
*
* **Details**
*
* This creates a new span for the layer's construction and execution. The span
* is automatically ended when the layer's scope is closed. This is useful for
* tracking the lifecycle and performance of layer initialization.
*
* **Example** (Wrapping a layer with a span)
*
* ```ts import.meta.vitest
* import { Context, Effect, Layer } from "effect"
*
* class Database extends Context.Service<Database, {
*   readonly query: (sql: string) => Effect.Effect<string>
* }>()("Database") {}
*
* class Logger extends Context.Service<Logger, {
*   readonly log: (msg: string) => Effect.Effect<void>
* }>()("Logger") {}
*
* const logs: Array<string> = []
*
* // Create layers with tracing
* const databaseLayer = Layer.effect(Database, Effect.gen(function*() {
*   return {
*     query: Effect.fn("Database.query")((sql: string) => Effect.succeed(`Result: ${sql}`))
*   }
* })).pipe(Layer.withSpan("database-initialization", {
*   attributes: { dbType: "postgres" }
* }))
*
* const loggerLayer = Layer.succeed(Logger, {
*   log: Effect.fn("Logger.log")((msg: string) => Effect.sync(() => logs.push(msg)))
* }).pipe(Layer.withSpan("logger-initialization"))
*
* // Combine traced layers
* const appLayer = Layer.mergeAll(databaseLayer, loggerLayer).pipe(
*   Layer.withSpan("app-initialization", {
*     onEnd: (span, exit) =>
*       Effect.sync(() => logs.push(`Application initialization completed: ${exit._tag}`))
*   })
* )
*
* const program = Effect.gen(function*() {
*   const database = yield* Database
*   const logger = yield* Logger
*
*   yield* logger.log("Application ready")
*   return yield* database.query("SELECT * FROM users")
* }).pipe(Effect.provide(appLayer))
* Effect.runSync(program) // => "Result: SELECT * FROM users"
* logs // => ["Application ready", "Application initialization completed: Success"]
* ```
*
* @stability stable
* @category tracing
* @since 2.0.0
*/
const withSpan = function() {
	const dataFirst = typeof arguments[0] !== "string";
	const name = dataFirst ? arguments[1] : arguments[0];
	const options = addSpanStackTrace(dataFirst ? arguments[2] : arguments[1]);
	if (dataFirst) {
		const self = arguments[0];
		return unwrap(map(options?.onEnd !== void 0 ? tap$1(makeSpanScoped(name, options), (span) => addFinalizer((exit) => options.onEnd(span, exit))) : makeSpanScoped(name, options), (span) => withParentSpan(self, span, options)));
	}
	return (self) => unwrap(map(options?.onEnd !== void 0 ? tap$1(makeSpanScoped(name, options), (span) => addFinalizer((exit) => options.onEnd(span, exit))) : makeSpanScoped(name, options), (span) => withParentSpan(self, span, options)));
};
/**
* Wraps a layer so spans created during its construction use the supplied span
* as their parent.
*
* **Details**
*
* Use this to attach layer construction to an existing trace hierarchy. This API
* does not create or end the supplied parent span.
*
* When the supplied span is a native `Span`, layer construction also receives
* diagnostic information that helps associate failures with the layer call site.
* External spans are only installed as the parent span and do not add this
* diagnostic call-site information.
*
* **Example** (Attaching layers to an existing parent span)
*
* ```ts import.meta.vitest
* import { Context, Effect, Layer, Tracer } from "effect"
*
* class Database extends Context.Service<Database, {
*   readonly query: (sql: string) => Effect.Effect<string>
* }>()("Database") {}
*
* class Cache extends Context.Service<Cache, {
*   readonly get: (key: string) => Effect.Effect<string | null>
* }>()("Cache") {}
*
* // Create layers
* const DatabaseLayer = Layer.effect(Database, Effect.gen(function*() {
*   return {
*     query: Effect.fn("Database.query")((sql: string) => Effect.succeed(`DB: ${sql}`))
*   }
* }))
*
* const CacheLayer = Layer.effect(Cache, Effect.gen(function*() {
*   return {
*     get: Effect.fn("Cache.get")((key: string) => Effect.succeed(`Cache: ${key}`))
*   }
* }))
*
* // Use with an existing parent span from Effect.withSpan
* const program = Effect.withSpan("application-startup")(
*   Effect.gen(function*() {
*     const parentSpan = yield* Tracer.ParentSpan
*
*     // Both layers will be children of "application-startup" span
*     const AppLayer = Layer.mergeAll(DatabaseLayer, CacheLayer).pipe(
*       Layer.withParentSpan(parentSpan)
*     )
*
*     const context = yield* Layer.build(AppLayer)
*     const database = Context.get(context, Database)
*     const cache = Context.get(context, Cache)
*
*     const dbResult = yield* database.query("SELECT * FROM users")
*     const cacheResult = yield* cache.get("user:123")
*
*     return { dbResult, cacheResult }
*   })
* )
* Effect.runSync(Effect.scoped(program)) // => { dbResult: "DB: SELECT * FROM users", cacheResult: "Cache: user:123" }
* ```
*
* @stability stable
* @category tracing
* @since 2.0.0
*/
const withParentSpan = function() {
	const dataFirst = isLayer(arguments[0]);
	const span = dataFirst ? arguments[1] : arguments[0];
	let options = dataFirst ? arguments[2] : arguments[1];
	let provideStackFrame = identity;
	if (span._tag === "Span") {
		options = addSpanStackTrace(options);
		provideStackFrame = provideSpanStackFrame(span.name, options?.captureStackTrace);
	}
	const parentSpanLayer = parentSpan(span);
	if (dataFirst) return provide(provideStackFrame(arguments[0]), parentSpanLayer);
	return (self) => provide(provideStackFrame(self), parentSpanLayer);
};
const provideSpanStackFrame = (name, stack) => {
	stack = typeof stack === "function" ? stack : constUndefined;
	return updateService(CurrentStackFrame, (parent) => ({
		name,
		stack,
		parent
	}));
};
export { CurrentMemoMap, Layer_exports, build, buildWithMemoMap, buildWithScope, catch_ as catch, catchCause, catchTag, effect, effectContext, effectDiscard, empty, flatMap, forkMemoMap, forkMemoMapUnsafe, fresh, fromBuild, fromBuildMemo, isLayer, launch, makeMemoMap, makeMemoMapUnsafe, merge, mergeAll, mock, orDie, parentSpan, provide, provideMerge, satisfiesErrorType, satisfiesServicesType, satisfiesSuccessType, span, succeed, succeedContext, suspend, sync, syncContext, tap, tapCause, tapError, unwrap, updateService, withParentSpan, withSpan };
