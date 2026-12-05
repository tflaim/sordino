#!/usr/bin/env node
// The click that wakes a service worker is delivered only to listeners
// registered while the worker script evaluates. Creating the menu on that
// same wake collides with the id Chrome already stored (c1cccca).
import { readFileSync } from 'node:fs'
import ts from 'typescript'

const file = process.argv[2] ?? 'src/entrypoints/background.ts'
const text = readFileSync(file, 'utf8')
const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)

const failures = []
let clickListenerAtEvaluation = false
let menuOnInstalled = false
let menuOnStartup = false

function callee(node) {
  return node.expression.getText(source).replace(/\s+/g, '')
}

function lineOf(node) {
  const { line, character } = source.getLineAndCharacterOfPosition(node.getStart(source))
  return `${file}:${line + 1}:${character + 1}`
}

function lifecycleListener(call) {
  let current = call.parent
  while (current) {
    if (
      ts.isArrowFunction(current) ||
      ts.isFunctionExpression(current) ||
      ts.isFunctionDeclaration(current)
    ) {
      const parent = current.parent
      if (ts.isCallExpression(parent) && parent.arguments.includes(current)) {
        const name = callee(parent)
        if (name === 'chrome.runtime.onInstalled.addListener') return 'onInstalled'
        if (name === 'chrome.runtime.onStartup.addListener') return 'onStartup'
      }
    }
    current = current.parent
  }
  return null
}

function isFunction(node) {
  return (
    ts.isFunctionDeclaration(node) ||
    ts.isFunctionExpression(node) ||
    ts.isArrowFunction(node) ||
    ts.isMethodDeclaration(node) ||
    ts.isConstructorDeclaration(node)
  )
}

function visit(node, depth) {
  if (ts.isCallExpression(node)) {
    const name = callee(node)
    if (name === 'chrome.contextMenus.onClicked.addListener') {
      if (depth === 0) clickListenerAtEvaluation = true
      else {
        failures.push(
          `${lineOf(node)} Register chrome.contextMenus.onClicked.addListener at module scope, while the worker script evaluates, before any await. A listener inside a function misses the click that woke the worker (c1cccca).`
        )
      }
    }
    if (name === 'chrome.contextMenus.create' || name.endsWith('.contextMenus.create')) {
      failures.push(
        `${lineOf(node)} Do not call contextMenus.create here. Call installMuteThisSiteMenu from onInstalled and onStartup; creating the menu on every wake collides on the id (c1cccca).`
      )
    }
    if (name === 'installMuteThisSiteMenu') {
      const where = lifecycleListener(node)
      if (where === 'onInstalled') menuOnInstalled = true
      else if (where === 'onStartup') menuOnStartup = true
      else {
        failures.push(
          `${lineOf(node)} Call installMuteThisSiteMenu only from chrome.runtime.onInstalled and onStartup. A call on every worker start collides on the menu id (c1cccca).`
        )
      }
    }
  }
  const childDepth = isFunction(node) ? depth + 1 : depth
  ts.forEachChild(node, (child) => visit(child, childDepth))
}

visit(source, 0)

if (!clickListenerAtEvaluation) {
  failures.push(
    `${file}:1:1 Register chrome.contextMenus.onClicked.addListener at module scope, while the worker script evaluates, before any await (c1cccca).`
  )
}
if (!menuOnInstalled || !menuOnStartup) {
  failures.push(
    `${file}:1:1 Call installMuteThisSiteMenu from both chrome.runtime.onInstalled and onStartup, and not from anywhere else (c1cccca).`
  )
}

if (failures.length > 0) {
  for (const failure of failures) console.error(failure)
  process.exit(1)
}
console.log(
  `${file}: Mute this site is listened for at evaluation and installed on install and startup.`
)
