import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettierConfig from 'eslint-config-prettier';

/**
 * ESLint 9+ flat config
 * - js.configs.recommended：JS 基础规则
 * - tseslint.configs.recommended：TS 类型无关规则
 * - prettierConfig：关闭与 Prettier 冲突的格式类规则（格式交给 Prettier）
 */
export default tseslint.config(
  {
    ignores: ['dist/', 'node_modules/', 'coverage/', 'drizzle/'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  prettierConfig,
  {
    files: ['src/**/*.ts'],
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': ['error', { prefer: 'type-imports' }],
    },
  },
);
