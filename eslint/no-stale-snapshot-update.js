/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow state updates that spread a value from the current render instead of the previous state.',
    },
    schema: [],
    messages: {
      stale:
        'Update from the previous value (`{{callee}}(prev => ({ ...prev }))`). Spreading `{{name}}` from this render drops every same-tick edit but the last, as the schedule day toggles did (#22, 63c1176).',
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        const callee = node.callee
        if (callee.type !== 'Identifier') return
        if (!/^(?:set[A-Z]\w*|onChange|onUpdate)$/.test(callee.name)) return
        const arg = node.arguments[0]
        if (arg?.type !== 'ObjectExpression') return
        for (const prop of arg.properties) {
          if (prop.type !== 'SpreadElement' || prop.argument.type !== 'Identifier') continue
          context.report({
            node: prop,
            messageId: 'stale',
            data: { callee: callee.name, name: prop.argument.name },
          })
        }
      },
    }
  },
}
