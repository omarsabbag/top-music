import { expect, test } from 'vitest'
import { readSongFiles } from '../../src/lib/sync/files'

test('adds a title from the filename when missing', async () => {
  const [body] = await readSongFiles([new File(['[G]La la'], 'Minha Música.txt')])
  expect(body).toBe('{title: Minha Música}\n[G]La la')
})

test('keeps an existing title', async () => {
  const [body] = await readSongFiles([new File(['{title: Real}\nLa'], 'other.cho')])
  expect(body).toBe('{title: Real}\nLa')
})

test('reads several files in order and strips a BOM', async () => {
  const bodies = await readSongFiles([new File(['﻿A'], 'one.txt'), new File(['B'], 'two.chopro')])
  expect(bodies).toEqual(['{title: one}\nA', '{title: two}\nB'])
})
