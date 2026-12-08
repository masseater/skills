// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/internal/schema/templateLiteral.js
function numberStep() {
	let exponentDigits;
	let signedExponentDigits;
	let exponent;
	let fraction;
	let unsigned;
	let finish;
	return (char, suffix) => {
		let match;
		if (char >= "0" && char <= "9") {
			exponentDigits = signedExponentDigits = exponentDigits || finish;
			fraction = fraction || exponent || finish;
			match = unsigned = unsigned || exponent || finish;
			exponent = void 0;
		} else {
			const sign = char === "+" || char === "-";
			const decimal = char === "." ? fraction : void 0;
			match = sign ? unsigned : decimal;
			unsigned = decimal;
			exponent = char === "e" || char === "E" ? signedExponentDigits : void 0;
			signedExponentDigits = sign ? exponentDigits : void 0;
			exponentDigits = fraction = void 0;
		}
		finish = suffix;
		return match;
	};
}
/** Builds fresh state for one right-to-left scan. @internal */
function makeSteps(ast) {
	const steps = [];
	for (let i = ast.encodedParts.length - 1; i >= 0; i--) {
		steps.push((_, next, pos) => next && {
			end: pos,
			next
		});
		const literal = ast.literals[i];
		if (literal !== void 0) {
			const pending = new Array(literal.length);
			steps.push((_, suffix, pos, input) => {
				pending.push(suffix);
				const match = pending.shift();
				return input.startsWith(literal, pos) ? match : void 0;
			});
		} else if (ast.encodedParts[i]._tag === "Number") steps.push(numberStep());
		else {
			let longest;
			steps.push((_, suffix) => longest ??= suffix);
		}
	}
	return steps;
}
/** @internal */
function segment(steps, input) {
	const end = input.length;
	const out = [];
	let start = 0;
	let match;
	for (let pos = end; pos >= start; pos--) {
		match = pos === end ? { end } : void 0;
		const char = input.charAt(pos);
		for (const step of steps) match = step(char, match, pos, input);
	}
	if (!match) return void 0;
	while (match.next) {
		out.push(input.slice(start, match.end));
		start = match.end;
		match = match.next;
	}
	return out;
}
export { makeSteps, segment };
