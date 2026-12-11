import { FormikReimaginedState, FormikReimaginedErrors } from './types';
import { swap, move, insert, replace, copyArray } from './arrayUtils';
import { runValidationSchema, runValidateHandler } from './errors';
import { ObjectSchema } from 'yup';

export type BaseMessage =
  | { type: 'SET_ERRORS'; payload: FormikReimaginedErrors }
  | {
      type: 'SET_FIELD_VALUE';
      payload: { field: string; value?: any; resetInitialValues?: boolean };
    }
  | { type: 'SET_TOUCHED'; payload: { field: string } }
  | {
      type: 'SET_VALUES';
      payload: { values: any; resetInitialValues?: boolean };
    }
  | { type: 'PUSH_A'; payload: { field: string; value?: any } }
  | {
      type: 'SWAP_A';
      payload: { field: string; indexA: number; indexB: number };
    }
  | { type: 'MOVE_A'; payload: { field: string; from: number; to: number } }
  | { type: 'INSERT_A'; payload: { field: string; index: number; value?: any } }
  | {
      type: 'REPLACE_A';
      payload: { field: string; index: number; value?: any };
    }
  | { type: 'UNSHIFT_A'; payload: { field: string; value?: any } }
  | { type: 'REMOVE_A'; payload: { field: string; index: number } }
  | {
      type: 'FLIP_CB';
      payload: { field: string; checked: boolean; value: any };
    };

export type Message = BaseMessage;
/** Return the next value for a checkbox */
function getValueForCheckbox(
  currentValue: string | any[],
  checked: boolean,
  valueProp: any
) {
  // eslint-disable-next-line eqeqeq
  if (valueProp == 'true' || valueProp == 'false') {
    return !!checked;
  }

  if (checked && valueProp) {
    return Array.isArray(currentValue)
      ? currentValue.concat(valueProp)
      : [valueProp];
  }
  if (!Array.isArray(currentValue)) {
    return !currentValue;
  }
  const index = currentValue.indexOf(valueProp);
  if (index < 0) {
    return currentValue;
  }
  return currentValue.slice(0, index).concat(currentValue.slice(index + 1));
}
// State reducer
export function formikReimaginedReducer<Values extends object>(
  state: FormikReimaginedState<Values>,
  msg: Message
) {
  switch (msg.type) {
    case 'SET_ERRORS': {
      return {
        ...state,
        errors: aggregate([msg.payload, state.errors]),
        errorsSet: true,
      };
    }
    case 'SET_TOUCHED': {
      return {
        ...state,
        touched: { ...state.touched, [msg.payload.field]: true },
      };
    }
    case 'SET_FIELD_VALUE': {
      const values: any = {
        ...(state.values as any),
        [msg.payload.field]: msg.payload.value,
      };
      return setValuesAndTouched(
        state,
        values,
        msg.payload.resetInitialValues || false
      );
    }
    case 'SET_VALUES': {
      return setValuesAndTouched(
        state,
        {
          ...state.values,
          ...msg.payload.values,
        },
        msg.payload.resetInitialValues || false
      );
    }
    case 'FLIP_CB': {
      const field = msg.payload.field;
      const values: any = {
        ...(state.values as any),
        [field]: getValueForCheckbox(
          (state.values as any)[field],
          msg.payload.checked,
          msg.payload.value
        ),
      };
      return setValuesAndTouched(state, values, false);
    }
    case 'PUSH_A': {
      const field = msg.payload.field;
      const values: any = {
        ...(state.values as any),
        [field]: [...(state.values as any)[field], msg.payload.value],
      };
      return setValuesAndTouched(state, values, false);
    }
    case 'SWAP_A': {
      const field = msg.payload.field;
      const values: any = {
        ...(state.values as any),
        [field]: swap(
          (state.values as any)[field],
          msg.payload.indexA,
          msg.payload.indexB
        ),
      };
      return setValuesAndTouched(state, values, false);
    }
    case 'MOVE_A': {
      const field = msg.payload.field;
      const values: any = {
        ...(state.values as any),
        [field]: move(
          (state.values as any)[field],
          msg.payload.from,
          msg.payload.to
        ),
      };
      return setValuesAndTouched(state, values, false);
    }
    case 'INSERT_A': {
      const field = msg.payload.field;
      const values: any = {
        ...(state.values as any),
        [field]: insert(
          (state.values as any)[field],
          msg.payload.index,
          msg.payload.value
        ),
      };
      return setValuesAndTouched(state, values, false);
    }
    case 'REPLACE_A': {
      const field = msg.payload.field;
      const values: any = {
        ...(state.values as any),
        [field]: replace(
          (state.values as any)[field],
          msg.payload.index,
          msg.payload.value
        ),
      };
      return setValuesAndTouched(state, values, false);
    }
    case 'UNSHIFT_A': {
      const field = msg.payload.field;
      const currentArray = (state.values as any)[field];
      const values: any = {
        ...(state.values as any),
        [field]: currentArray
          ? [msg.payload.value, ...currentArray]
          : [msg.payload.value],
      };
      return setValuesAndTouched(state, values, false);
    }
    case 'REMOVE_A': {
      const field = msg.payload.field;
      const currentArray = (state.values as any)[field];
      const copy = currentArray ? copyArray(currentArray) : [];
      copy.splice(msg.payload.index, 1);
      const values: any = { ...(state.values as any), [field]: copy };
      return setValuesAndTouched(state, values, false);
    }
    default:
      return state;
  }
}

/** Values whose JSON form is equal exactly when they are `===`. */
function isJsonPrimitive(value: unknown) {
  return (
    typeof value === 'string' ||
    typeof value === 'boolean' ||
    (typeof value === 'number' && Number.isFinite(value))
  );
}

function valueEquals(value: unknown, initialValue: unknown) {
  if (value === initialValue) {
    return true;
  }
  if (isJsonPrimitive(value) && isJsonPrimitive(initialValue)) {
    return false;
  }
  return JSON.stringify(value) === JSON.stringify(initialValue);
}

/**
 * Returns state with replaced values and touched
 * touched is a new object with all the changed property values compared to initial values set to true.
 *
 * For instance:
 * initalValues: `{ "a":1, "b":2 }`
 * values: `{ "a":10, "b":2 }`
 * becomes
 * `{ "a":true }`
 */
function setValuesAndTouched<Values extends object>(
  state: FormikReimaginedState<Values>,
  values: Values,
  resetInitialValues: boolean
): FormikReimaginedState<Values> {
  const initialValues = resetInitialValues ? values : state.initialValues;
  const touched: { [field: string]: boolean } = resetInitialValues
    ? {}
    : Object.keys(values).reduce((prev, c) => {
        if (!valueEquals((values as any)[c], (initialValues as any)[c])) {
          prev[c] = true;
        }
        return prev;
      }, {} as any);
  return {
    ...state,
    touched,
    values,
    initialValues,
  };
}

/** */
function aggregate<T, V>(maps: Map<T, V>[]) {
  return new Map(
    maps
      .map(m => Array.from(m.entries()))
      .reduce((acc, entries) => acc.concat(entries), [] as [T, V][])
  );
}

export interface ErrorReducerOptions {
  validateChangedFieldOnly?: boolean;
}

const schemaErrorsByState = new WeakMap<object, FormikReimaginedErrors>();

function isUnderField(key: string, field: string) {
  return (
    key === field || key.startsWith(field + '.') || key.startsWith(field + '[')
  );
}

function validateSchema<Values extends object>(
  validationSchema: ObjectSchema<Values>,
  state: FormikReimaginedState<Values>,
  nextState: FormikReimaginedState<Values>,
  msg: Message,
  validateChangedFieldOnly: boolean
): FormikReimaginedErrors {
  const previous = schemaErrorsByState.get(state);
  if (
    !validateChangedFieldOnly ||
    msg.type !== 'SET_FIELD_VALUE' ||
    !previous
  ) {
    return runValidationSchema(validationSchema, nextState.values);
  }
  const field = msg.payload.field;
  const errors: FormikReimaginedErrors = new Map(
    Array.from(previous).filter(([key]) => !isUnderField(key, field))
  );
  runValidationSchema(validationSchema, nextState.values, field).forEach(
    (message, key) => errors.set(key, message)
  );
  return errors;
}

export function formikReimaginedErrorReducer<Values extends object>(
  validationSchema: ObjectSchema<Values> | undefined,
  validate:
    | { (values: Values, field?: string): FormikReimaginedErrors }
    | undefined,
  { validateChangedFieldOnly = false }: ErrorReducerOptions = {}
) {
  return function formikReimaginedErrorReducer(
    state: FormikReimaginedState<Values>,
    msg: Message
  ) {
    const nextState =
      msg.type === 'SET_ERRORS' ? state : formikReimaginedReducer(state, msg);
    const errors: FormikReimaginedErrors[] = [];
    const schemaErrors = validationSchema
      ? validateSchema(
          validationSchema,
          state,
          nextState,
          msg,
          validateChangedFieldOnly
        )
      : undefined;
    if (schemaErrors) {
      errors.push(schemaErrors);
    }
    if (validate) {
      errors.push(runValidateHandler(validate, nextState.values));
    }
    if (msg.type === 'SET_ERRORS') {
      errors.push(msg.payload);
    }
    const result = {
      ...nextState,
      errors: aggregate(errors),
      errorsSet: msg.type === 'SET_ERRORS',
    };
    if (schemaErrors) {
      schemaErrorsByState.set(result, schemaErrors);
    }
    return result;
  };
}
