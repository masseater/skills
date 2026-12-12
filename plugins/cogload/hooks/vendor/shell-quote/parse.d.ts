declare namespace parse {
	
	export interface ControlOperator {
		op: '||' | '&&' | ';;&' | ';;' | ';&' | '|&' | '<(' | '>(' | '<<<' | '<<-' | '<<' | '>>' | '>&' | '>|' | '&>>' | '&>' | '<&' | '<>' | '&' | ';' | '(' | ')' | '|' | '<' | '>';
	}

	
	export interface GlobPattern {
		op: 'glob';
		pattern: string;
	}

	
	export interface Comment {
		comment: string;
	}

	
	export type ParseEntry = string | ControlOperator | GlobPattern | Comment;

	
	export interface ParseOptions {
		
		escape?: string;
		
		splitUnquoted?: boolean | string;
	}

	export type Env =
		| Record<string, string | undefined>
		| ((key: string) => string | object | undefined);
}


declare function parse<T extends string | object = never>(
	s: string,
	env?: parse.Env,
	opts?: parse.ParseOptions,
): (parse.ParseEntry | T)[];

export = parse;
