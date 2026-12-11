import * as yup from 'yup';
import { formikReimaginedErrorReducer, Message } from '../src/reducer';
import { FormikReimaginedState } from '../src/types';

interface Row {
  name: string;
}

interface Values {
  title: string;
  rows: Row[];
}

const schema = yup.object({
  title: yup.string().required(),
  rows: yup.array().of(yup.object({ name: yup.string().required() })),
}) as unknown as yup.ObjectSchema<Values>;

const initial: FormikReimaginedState<Values> = {
  initialValues: { title: 'a', rows: [{ name: 'x' }, { name: 'y' }] },
  values: { title: 'a', rows: [{ name: 'x' }, { name: 'y' }] },
  errors: new Map(),
  touched: {},
};

const setField = (field: keyof Values, value: unknown): Message => ({
  type: 'SET_FIELD_VALUE',
  payload: { field, value },
});

const changedFieldOnly = formikReimaginedErrorReducer<Values>(
  schema,
  undefined,
  { validateChangedFieldOnly: true }
);
const fullValidation = formikReimaginedErrorReducer<Values>(schema, undefined);

describe('validateChangedFieldOnly', () => {
  it('keeps errors of other fields and replaces those of the changed field', () => {
    const messages = [
      setField('rows', [{ name: '' }, { name: '' }]),
      setField('title', ''),
      setField('rows', [{ name: 'x' }, { name: '' }]),
    ];
    const state = messages.reduce(changedFieldOnly, initial);

    expect(state.errors).toEqual(
      new Map([
        ['title', 'title is a required field'],
        ['rows[1].name', 'rows[1].name is a required field'],
      ])
    );
  });

  it('matches full validation for a schema without cross-field rules', () => {
    const messages = [
      setField('title', ''),
      setField('rows', [{ name: '' }]),
      { type: 'SET_TOUCHED', payload: { field: 'title' } } as Message,
      setField('title', 'b'),
      {
        type: 'PUSH_A',
        payload: { field: 'rows', value: { name: '' } },
      } as Message,
      setField('rows', [{ name: 'z' }, { name: '' }]),
    ];

    messages.reduce(
      (states, msg) => {
        const [fast, full] = states;
        const next = [changedFieldOnly(fast, msg), fullValidation(full, msg)];
        expect(next[0].errors).toEqual(next[1].errors);
        return next;
      },
      [initial, initial]
    );
  });

  it('merges errors passed with SET_ERRORS', () => {
    const state = [
      setField('title', ''),
      {
        type: 'SET_ERRORS',
        payload: new Map([['server', 'down']]),
      } as Message,
    ].reduce(changedFieldOnly, initial);

    expect(state.errors).toEqual(
      new Map([
        ['title', 'title is a required field'],
        ['server', 'down'],
      ])
    );
  });
});
