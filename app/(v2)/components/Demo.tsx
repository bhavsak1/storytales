'use client'

import { useState } from 'react'
import { BlankButton, FillBlank, WordPicker } from '@/app/components/v2'

const LOVES = ['elephants', 'dinosaurs', 'cricket', 'rockets', 'mangoes', 'trains', 'dancing', 'dragons']

export function SentenceDemo() {
  const [name, setName] = useState('Meera')
  const [age, setAge] = useState('5')
  const [loves, setLoves] = useState(['elephants'])
  const [open, setOpen] = useState(true)
  return (
    <div className="flex flex-col gap-6">
      <p className="m-0 font-serif text-[30px] sm:text-[40px] leading-[1.45] [text-shadow:var(--shadow-headline)]">
        Once upon a time, <FillBlank id="demo-name" label="Child's name" value={name} onChange={(e) => setName(e.target.value)} width="7em" />, age{' '}
        <FillBlank id="demo-age" label="Age" value={age} onChange={(e) => setAge(e.target.value)} width="2.2em" className="text-center" inputMode="numeric" />, who loved{' '}
        <BlankButton aria-expanded={open} aria-controls="demo-loves" onClick={() => setOpen(!open)}>
          {loves[0] || 'something'}
        </BlankButton>
        .
      </p>
      {open && (
        <div id="demo-loves">
          <WordPicker label="What they love" words={LOVES} selected={loves} onChange={setLoves} />
        </div>
      )}
    </div>
  )
}
