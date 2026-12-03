export const onlyIf = <Value>(condition: boolean, value: Value): readonly Value[] => {
  if (condition) {
    return [value];
  }
  return [];
};

export const choose = <Value>(condition: boolean, whenTrue: Value, whenFalse: Value): Value => {
  if (condition) {
    return whenTrue;
  }
  return whenFalse;
};
