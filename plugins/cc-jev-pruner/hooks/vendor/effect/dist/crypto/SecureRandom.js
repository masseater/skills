import { Service } from "../Context.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/crypto/SecureRandom.js
/**
* Cryptographically secure randomness: random bytes, uniform integers,
* shuffles, UUIDv4, UUIDv7, and ULIDs.
*
* The {@link SecureRandom} service is built from one `randomBytes` primitive
* with {@link make}. {@link layerWebCrypto} draws from `getRandomValues` on
* the `WebCrypto` reference. The `*Unsafe` functions draw synchronously from
* `globalThis.crypto` for code that cannot use a service, such as constructors
* and model defaults.
*
* Every operation has a `never` error channel. A bad size or an empty range is
* a defect.
*
* **Gotchas**
*
* There are no float, boolean, or full-range integer helpers. Insecure random
* numbers belong to `effect/Random`, and a secure bit is `randomBytes(1)`.
*
* @stability unstable
* @since 4.0.0
*/
/**
* Service that generates cryptographically secure random values.
*
* **Details**
*
* Every operation is derived from `randomBytes`. See {@link make}.
*
* @stability unstable
* @category services
* @since 4.0.0
*/
var SecureRandom = class extends (/*#__PURE__*/ Service()("effect/crypto/SecureRandom")) {};
export { SecureRandom };
