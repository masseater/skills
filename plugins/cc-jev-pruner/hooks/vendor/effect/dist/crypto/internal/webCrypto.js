import { die, fail as fail$1, suspend, tryPromise } from "../../Effect.js";
import { hasProperty } from "../../Predicate.js";
import { CryptoError, InvalidKey, NotExtractable, Unsupported } from "../CryptoError.js";
import { WebCrypto } from "../WebCrypto.js";
// ../../node_modules/.pnpm/effect@4.2.0/node_modules/effect/dist/crypto/internal/webCrypto.js
/** @internal */
const subtleUnavailable = () => /* @__PURE__ */ new Error("crypto.subtle is unavailable; browsers expose it only in secure contexts");
/** @internal */
const fail = (module, method, reason) => fail$1(new CryptoError({
	module,
	method,
	reason
}));
/** @internal */
const invalidKey = (module, method, description) => fail(module, method, new InvalidKey({ description }));
/** @internal */
const notExtractable = (module, method) => fail(module, method, new NotExtractable({ description: "The CryptoKey is not extractable" }));
/**
* Moves an error raised by another module's function onto `module.method`.
*
* @internal
*/
const rehome = (module, method) => (error) => fail(module, method, error.reason);
/**
* Thrown inside {@link run} to fail with a typed reason instead of a defect,
* for checks that need the imported `CryptoKey`.
*
* @internal
*/
var Failure = class {
	reason;
	constructor(reason) {
		this.reason = reason;
	}
};
/**
* Maps an exception thrown by `crypto.subtle` in `module.layerWebCrypto` to a
* `CryptoError`.
*
* A {@link Failure} carries its own reason. `DataError` and
* `InvalidAccessError` are `InvalidKey`, and `NotSupportedError` is
* `Unsupported`, naming the algorithm and the layer. An `OperationError`
* becomes the reason from `onOperationError`, such as `DecryptionFailed` for a
* decryption. Any other exception is rethrown, which `Effect.tryPromise` turns
* into a defect.
*
* @internal
*/
const webCryptoError = (module, method, algorithm, cause, onOperationError) => toCryptoError(module, method, `${module}.layerWebCrypto`, algorithm, cause, onOperationError);
const toCryptoError = (module, method, provider, algorithm, cause, onOperationError) => {
	const reason = reasonFor(method, provider, algorithm, cause, onOperationError);
	if (reason === void 0) throw cause;
	return new CryptoError({
		module,
		method,
		reason
	});
};
const reasonFor = (method, provider, algorithm, cause, onOperationError) => {
	if (cause instanceof Failure) return cause.reason;
	switch (hasProperty(cause, "name") ? cause.name : void 0) {
		case "DataError": return new InvalidKey({
			description: "Invalid key data",
			cause
		});
		case "InvalidAccessError": return new InvalidKey({
			description: `The key cannot be used for ${method}`,
			cause
		});
		case "NotSupportedError": return new Unsupported({
			description: `${provider} does not provide ${algorithm}`,
			cause
		});
		case "OperationError": return onOperationError?.();
		default: return;
	}
};
/**
* Runs `f` on the `subtle` of a `Crypto` object in `module.layerWebCrypto`,
* dying when it is missing, as in an insecure browser context. Exceptions go
* through `onError`, which defaults to {@link webCryptoError}.
*
* @internal
*/
const run = (module, method, algorithm, crypto, f, onError = (cause) => webCryptoError(module, method, algorithm, cause)) => suspend(() => {
	const subtle = crypto?.subtle;
	if (subtle === void 0) return die(subtleUnavailable());
	return tryPromise({
		try: () => f(subtle),
		catch: onError
	});
});
/**
* {@link run} on the `WebCrypto` reference, for the top-level functions that
* have no layer to read it from. `crypto.subtle` is named as the provider
* that declined an algorithm.
*
* @internal
*/
const runWithReference = (module, method, algorithm, f) => WebCrypto.use((crypto) => run(module, method, algorithm, crypto, f, (cause) => toCryptoError(module, method, "crypto.subtle", algorithm, cause)));
export { Failure, fail, invalidKey, notExtractable, rehome, run, runWithReference, subtleUnavailable, webCryptoError };
