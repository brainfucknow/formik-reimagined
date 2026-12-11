import { ObjectSchema } from 'yup';
import { FormikReimaginedErrors, FormikReimaginedValues } from './types';

/**
 * Formik configuration options.
 */
export interface FormikReimaginedConfig<
  Props,
  Values extends FormikReimaginedValues = FormikReimaginedValues
> {
  /**
   * A Yup Schema
   */
  validationSchema?:
    | ObjectSchema<Values>
    | { (props: Props): ObjectSchema<Values> };

  /**
   * Validation function. Must return an error object where that object keys map to corresponding value.
   */
  validate?: (values: Values, field?: string) => FormikReimaginedErrors;

  /**
   * When a single field changes, run `validationSchema` for that field only
   * and keep the other fields' schema errors. Much faster for large schemas,
   * but rules that read other fields (`when`, `ref`, `this.parent`) are not
   * re-run when those other fields change. Default `false`.
   */
  validateChangedFieldOnly?: boolean;
}

/**
 * withFormik() configuration options.
 */
export interface WithFormikReimaginedConfig<
  Props,
  Values extends FormikReimaginedValues = FormikReimaginedValues
> extends FormikReimaginedConfig<Props, Values> {
  /**
   * Map props to the form values
   */
  mapPropsToValues?: (props: Props) => Values;
}
