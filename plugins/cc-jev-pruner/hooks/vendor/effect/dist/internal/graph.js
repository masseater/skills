import { equals, symbol } from "../Equal.js";
import { combine, hash, number, optimize, string, symbol as symbol$1 } from "../Hash.js";
import { NodeInspectSymbol } from "../Inspectable.js";
import { none, some } from "../Option.js";
import { pipeArguments } from "../Pipeable.js";
import { hasProperty } from "../Predicate.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/internal/graph.js
/** @internal */
const TypeId = "~effect/Graph";
/** @internal */
const isGraph = (u) => hasProperty(u, TypeId);
/** @internal */
const toImpl = (graph) => graph;
const edgeEquals = (type, self, that) => (type === "directed" ? self.source === that.source && self.target === that.target : self.source === that.source && self.target === that.target || self.source === that.target && self.target === that.source) && equals(self.data, that.data);
const edgeHash = (type, edge) => type === "directed" ? hash(edge) : optimize(combine(hash(edge.data), endpointsHash(edge.source, edge.target)));
/**
* Addition is commutative and does not cancel self-loops.
*
* @internal
*/
const endpointsHash = (source, target) => combine(0, hash(source)) + combine(0, hash(target));
const graphSeed = /*#__PURE__*/ string("Graph");
const ProtoGraph = {
	[TypeId]: {
		_N: (_) => _,
		_E: (_) => _
	},
	[Symbol.iterator]() {
		return this.nodes[Symbol.iterator]();
	},
	[NodeInspectSymbol]() {
		return this.toJSON();
	},
	[symbol](that) {
		if (hasProperty(that, "~effect/Graph")) {
			const thatImpl = toImpl(that);
			if (this.nodes.size !== thatImpl.nodes.size || this.edges.size !== thatImpl.edges.size || this.type !== thatImpl.type) return false;
			for (const [nodeIndex, nodeData] of this.nodes) if (!thatImpl.nodes.has(nodeIndex) || !equals(nodeData, thatImpl.nodes.get(nodeIndex))) return false;
			for (const [edgeIndex, edgeData] of this.edges) {
				const otherEdge = thatImpl.edges.get(edgeIndex);
				if (otherEdge === void 0 || !edgeEquals(this.type, edgeData, otherEdge)) return false;
			}
			return true;
		}
		return false;
	},
	[symbol$1]() {
		let hash$1 = graphSeed;
		hash$1 = hash$1 ^ string(this.type);
		hash$1 = hash$1 ^ number(this.nodes.size);
		hash$1 = hash$1 ^ number(this.edges.size);
		for (const [nodeIndex, nodeData] of this.nodes) hash$1 ^= combine(hash(nodeIndex), hash(nodeData));
		for (const [edgeIndex, edgeData] of this.edges) hash$1 ^= combine(hash(edgeIndex), edgeHash(this.type, edgeData));
		return optimize(hash$1);
	},
	toJSON() {
		return {
			_id: "Graph",
			nodeCount: this.nodes.size,
			edgeCount: this.edges.size,
			type: this.type
		};
	},
	toString() {
		return `Graph(${this.type}, ${this.nodes.size}, ${this.edges.size})`;
	},
	pipe() {
		return pipeArguments(this, arguments);
	}
};
/** @internal */
const make = (type, mutable) => {
	const graph = Object.create(ProtoGraph);
	graph.type = type;
	graph.mutable = mutable;
	graph.transforming = false;
	graph.nodes = /* @__PURE__ */ new Map();
	graph.edges = /* @__PURE__ */ new Map();
	graph.adjacency = /* @__PURE__ */ new Map();
	graph.reverseAdjacency = /* @__PURE__ */ new Map();
	graph.nextNodeIndex = 0;
	graph.nextEdgeIndex = 0;
	graph.acyclic = some(true);
	return graph;
};
/** @internal */
const snapshot = (graph) => {
	const impl = toImpl(graph);
	return {
		type: graph.type,
		nodes: Array.from(impl.nodes, ([index, data]) => ({
			index,
			data
		})).sort((a, b) => a.index - b.index),
		edges: Array.from(impl.edges, ([index, edge]) => ({
			index,
			source: edge.source,
			target: edge.target,
			data: edge.data
		})).sort((a, b) => a.index - b.index)
	};
};
/** @internal */
const hydrate = (snapshot) => {
	const graph = make(snapshot.type, false);
	for (const node of snapshot.nodes) {
		graph.nodes.set(node.index, node.data);
		graph.adjacency.set(node.index, []);
		graph.reverseAdjacency.set(node.index, []);
	}
	for (const edge of snapshot.edges) {
		graph.edges.set(edge.index, {
			source: edge.source,
			target: edge.target,
			data: edge.data
		});
		graph.adjacency.get(edge.source).push(edge.index);
		graph.reverseAdjacency.get(edge.target).push(edge.index);
		if (snapshot.type === "undirected") {
			graph.adjacency.get(edge.target).push(edge.index);
			graph.reverseAdjacency.get(edge.source).push(edge.index);
		}
	}
	graph.nextNodeIndex = snapshot.nodes.length === 0 ? 0 : snapshot.nodes[snapshot.nodes.length - 1].index + 1;
	graph.nextEdgeIndex = snapshot.edges.length === 0 ? 0 : snapshot.edges[snapshot.edges.length - 1].index + 1;
	graph.acyclic = none();
	return graph;
};
export { TypeId, endpointsHash, hydrate, isGraph, make, snapshot, toImpl };
