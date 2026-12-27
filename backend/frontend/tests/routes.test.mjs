import test from 'node:test'
import assert from 'node:assert/strict'
import { resolveRoute, routeTitle, workspacePaths, publicPages } from '../src/routes.ts'
test('public pages and direct URLs',()=>{for(const [path,page] of Object.entries(publicPages)){assert.deepEqual(resolveRoute(path),{kind:'public',page})}})
test('all workbench routes deep-link successfully',()=>{for(const [section,path] of Object.entries(workspacePaths)){assert.deepEqual(resolveRoute(path),{kind:'workspace',section});assert.deepEqual(resolveRoute(path+'/'),{kind:'workspace',section})}})
test('unrecognized URLs use not found',()=>{assert.deepEqual(resolveRoute('/invalid'),{kind:'public',page:'not-found'})})
test('routes have unique usable titles',()=>{const routes=[...Object.keys(publicPages),...Object.values(workspacePaths)];assert.equal(new Set(routes.map(p=>routeTitle(resolveRoute(p)))).size,routes.length)})
