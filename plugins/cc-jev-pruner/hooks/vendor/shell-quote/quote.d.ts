import parse = require('./parse.js');


declare function quote(args: readonly parse.ParseEntry[]): string;

export = quote;
