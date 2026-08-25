import { describe, expect, it } from 'vitest'
import { buildInstallDoc } from './install-doc'

const options = {
  serverBaseUrl: 'http://localhost:8080',
  webBaseUrl: 'http://localhost:3000',
}

describe('buildInstallDoc', () => {
  it('injects the backend server address into CLI commands', () => {
    const doc = buildInstallDoc(options)

    expect(doc).toContain('skillhub login --registry http://localhost:8080 --token <API Token>')
    expect(doc).toContain('--registry http://localhost:8080')
    expect(doc).toContain('后端服务地址：http://localhost:8080')
  })

  it('injects the web store address', () => {
    const doc = buildInstallDoc(options)

    expect(doc).toContain('Web 商店地址：http://localhost:3000')
  })

  it('keeps the install and search workflow commands', () => {
    const doc = buildInstallDoc(options)

    expect(doc).toContain('skillhub search')
    expect(doc).toContain('skillhub install')
    expect(doc).toContain('--dir')
  })

  it('uses @namespace/slug coordinates', () => {
    const doc = buildInstallDoc(options)

    expect(doc).toContain('@global/my-skill')
    expect(doc).toContain('@team-name/my-skill')
  })

  it('selects versions via --version instead of a coordinate suffix', () => {
    const doc = buildInstallDoc(options)

    expect(doc).toContain('--version 1.2.0')
    expect(doc).not.toMatch(/install[^\n]*@1\.2\.0/)
  })

  it('documents agent profiles, publish, and management commands', () => {
    const doc = buildInstallDoc(options)

    expect(doc).toContain('--agent claude-code')
    expect(doc).toContain('skillhub publish')
    expect(doc).toContain('skillhub list')
    expect(doc).toContain('skillhub doctor')
  })

  it('guides agents to ask users for a token created at /dashboard/tokens', () => {
    const doc = buildInstallDoc(options)

    expect(doc).toContain('http://localhost:3000/dashboard/tokens')
    expect(doc).toContain('API Token 只能由用户本人创建')
    expect(doc).toContain('只在创建成功时展示一次')
  })

  it('strips trailing slashes from configured addresses', () => {
    const doc = buildInstallDoc({
      serverBaseUrl: 'http://localhost:8080/',
      webBaseUrl: 'http://localhost:3000/',
    })

    expect(doc).toContain('--registry http://localhost:8080 ')
    expect(doc).toContain('Web 商店地址：http://localhost:3000，')
    expect(doc).not.toContain('http://localhost:8080/')
    expect(doc).not.toContain('http://localhost:3000/,')
    expect(doc).not.toContain('localhost:3000//')
    expect(doc).not.toContain('localhost:8080//')
  })

  it('never references the upstream clawhub CLI', () => {
    const doc = buildInstallDoc(options)

    expect(doc.toLowerCase()).not.toContain('clawhub')
  })
})
