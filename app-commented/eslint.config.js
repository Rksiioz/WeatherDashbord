// ESLint configuration in the "flat config" format (ESLint 9+): the file exports
// an array of config objects that are applied in order, later ones overriding
// earlier ones for the files they match. Run with `npm run lint`.

import js from '@eslint/js'
import pluginVue from 'eslint-plugin-vue'
import globals from 'globals'

export default [
  // Never lint generated folders.
  { ignores: ['dist/', 'coverage/'] },

  // Core JavaScript rules that catch real bugs: unused variables,
  // undefined names, unreachable code and so on.
  js.configs.recommended,

  // Rules for Vue single-file components, including the <template> part.
  // "recommended" is the strictest preset of the official Vue style guide
  // (e.g. one attribute per line in multi-line tags, no v-if with v-for).
  // The spread (...) is needed because the preset is itself an array.
  ...pluginVue.configs['flat/recommended'],

  // Application code runs in the browser: declare browser globals such as
  // window, document, fetch and localStorage so ESLint does not report them
  // as undefined.
  {
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: globals.browser,
    },
  },

  // Config files (vite.config.js, this file) run in Node.js instead.
  {
    files: ['*.config.js'],
    languageOptions: { globals: globals.node },
  },
]
