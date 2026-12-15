import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createPresignedDownload, createPresignedUpload, deleteObject, getObjectBytes, listObjects, putObject } from './s3'

const key = 'a//space +!%/雪.txt'
const objectUrl = 'https://storage.test:8443/s3/bucket/a//space%20%2B%21%25/%E9%9B%AA.txt'
const credential = 'example/20260101/us-east-1/s3/aws4_request'

beforeEach(() => {
  vi.stubEnv('S3_ENDPOINT', 'https://storage.test:8443/s3'); vi.stubEnv('S3_BUCKET', 'bucket')
  vi.stubEnv('S3_ACCESS_KEY', 'example'); vi.stubEnv('S3_SECRET_KEY', 'secret')
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
})
afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); vi.unstubAllGlobals() })

it('presigns encoded paths and binds the upload content type', async () => {
  const [download, upload] = await Promise.all([createPresignedDownload(key), createPresignedUpload({ key, contentType: 'text/plain' })])
  for (const [signing, headers, sig] of [
    [download, 'host', 'e90ec4a9133b03ebb73266f14aa0ecc3621e873340d8d409cb6b2f80cbe7e509'],
    [upload, 'content-type;host', '91a31fc741ccb87af0f9db15bd949612a4a1a579cea8fb94352641f7a6600035'],
  ] as const) {
    expect([signing.url.split('?')[0], signing.expiresIn]).toEqual([objectUrl, 900])
    expect(Object.fromEntries(new URL(signing.url).searchParams)).toMatchObject({
      'X-Amz-Algorithm': 'AWS4-HMAC-SHA256', 'X-Amz-Credential': credential, 'X-Amz-Date': '20260101T000000Z',
      'X-Amz-Expires': '900', 'X-Amz-SignedHeaders': headers, 'X-Amz-Signature': sig,
    })
  }
})

it('signs direct requests with the SHA-256 digest of the transmitted bytes', async () => {
  const fetchS3 = vi.fn<(url: string, init: RequestInit) => Promise<Response>>()
    .mockResolvedValueOnce(new Response(null, { status: 200 })).mockResolvedValueOnce(new Response('abc')).mockResolvedValueOnce(new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetchS3)
  await putObject(key, Buffer.from('xabcx').subarray(1, 4), 'text/plain')
  expect(await getObjectBytes(key)).toEqual(new Uint8Array([97, 98, 99]))
  await deleteObject(key)
  const empty = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
  const expected = [
    ['PUT', 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad', '7ae2f0d5a9689e60c13786f9b5b93edddeded2004ebbd7ab98da42eef112c26b'],
    ['GET', empty, '5433ca556f5a204a572e857a85b9b9fba0c13d177d0dc2c93bde00dfed8ce9b9'],
    ['DELETE', empty, '1971504fc3abc3f1f9120ea649cb43f947dee605936bd60b0aacf5de4e729ba2'],
  ] as const
  expect(fetchS3.mock.calls).toHaveLength(expected.length)
  for (const [[url, init], [method, payload, sig]] of fetchS3.mock.calls.map((c, i) => [c, expected[i]!] as const)) {
    const sent = new Request(url, init)
    expect([sent.url, sent.method, sent.headers.get('x-amz-content-sha256')]).toEqual([objectUrl, method, payload])
    if (method === 'PUT') expect(await sent.text()).toBe('abc')
    expect(sent.headers.get('authorization')).toBe(`AWS4-HMAC-SHA256 Credential=${credential}, SignedHeaders=${method === 'PUT' ? 'content-type;' : ''}host;x-amz-content-sha256;x-amz-date, Signature=${sig}`)
  }
})

it('reads object metadata and unescapes object keys and common prefixes once', async () => {
  vi.stubGlobal('fetch', async () => new Response(`<?xml version="1.0" encoding="UTF-8"?>
    <ListBucketResult xmlns="http://s3.amazonaws.com/doc/2006-03-01/"><IsTruncated>true</IsTruncated><NextContinuationToken>one&amp;two</NextContinuationToken>
      <CommonPrefixes><Prefix>photos/folder &amp; friends/</Prefix></CommonPrefixes>
      <Contents><Key>photos/&lt;file&#x20;one&gt; &amp;amp;.txt</Key><Size>12</Size><LastModified>2026-01-01T00:00:00.000Z</LastModified></Contents>
      <Contents><Key>photos/&#38634;&apos;s.txt</Key><Size>0</Size></Contents>
    </ListBucketResult>`))
  expect(await listObjects('photos/')).toEqual({
    Contents: [{ Key: 'photos/<file one> &amp;.txt', Size: 12, LastModified: new Date('2026-01-01T00:00:00.000Z') }, { Key: "photos/雪's.txt", Size: 0, LastModified: undefined }],
    CommonPrefixes: [{ Prefix: 'photos/folder & friends/' }], IsTruncated: true, NextContinuationToken: 'one&two',
  })
})
