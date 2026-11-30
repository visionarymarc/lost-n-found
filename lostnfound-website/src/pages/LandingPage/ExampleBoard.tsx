import { useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import Icon, { type IconName } from '../../components/Icon'
import useReducedMotion from '../../hooks/useReducedMotion'

const items: { title: string; location: string; type: 'lost' | 'found'; icon: IconName }[] = [
  { title: 'Headphones', location: 'Campus library', type: 'found', icon: 'headphones' },
  { title: 'House keys', location: 'Student center', type: 'lost', icon: 'keys' },
  { title: 'Blue backpack', location: 'Science building', type: 'found', icon: 'bag' },
  { title: 'Favorite sweater', location: 'Lecture hall', type: 'lost', icon: 'shirt' },
]

export default function ExampleBoard() {
  const [filter, setFilter] = useState('all')
  const reduced = useReducedMotion()
  const visible = (filter === 'all' ? items : items.filter(item => item.type === filter)).slice(0, 2)
  return <div className="welcome-scene">
    <div className="welcome-orbit orbit-one" aria-hidden="true" />
    <div className="welcome-orbit orbit-two" aria-hidden="true" />
    <motion.div className="welcome-floating-icon floating-bag" aria-hidden="true"
      initial={reduced ? false : { opacity: 0, y: 24, rotate: -18 }} animate={{ opacity: 1, y: 0, rotate: -12 }}
      transition={{ duration: reduced ? 0 : 0.8, delay: reduced ? 0 : 0.25 }}>
      <Icon name="bag" className="size-10" />
    </motion.div>
    <motion.section className="welcome-board" aria-label="Example lost and found listings"
      initial={reduced ? false : { opacity: 0, y: 32, rotate: 0 }} animate={{ opacity: 1, y: 0, rotate: -3 }}
      transition={{ duration: reduced ? 0 : 0.65, ease: 'easeOut' }}>
      <div className="welcome-board-header"><span className="welcome-board-mark"><Icon name="compass" /></span><span>Example board</span><Icon name="grid" className="size-4 ml-auto" /></div>
      <h2>Lost & found</h2>
      <div className="welcome-filters" role="group" aria-label="Filter example listings">
        {['all', 'lost', 'found'].map(value => <button key={value} type="button" aria-pressed={filter === value}
          onClick={() => setFilter(value)}>{value === 'all' ? 'All items' : value === 'lost' ? 'Lost' : 'Found'}</button>)}
      </div>
      <div className="welcome-example-items" aria-live="polite" aria-atomic="true">
        <AnimatePresence mode="popLayout" initial={false}>
          {visible.map(item => <motion.article key={item.title} className={`welcome-item welcome-item-${item.type}`}
            initial={reduced ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.2 }}>
            <div className="welcome-item-art"><span /><Icon name={item.icon} className="welcome-item-icon" /></div>
            <div className="welcome-item-info"><span className="welcome-item-status">{item.type === 'found' ? 'Found' : 'Lost'}</span>
              <h3>{item.title}</h3><p><Icon name="pin" className="size-3.5" />{item.location}</p></div>
          </motion.article>)}
        </AnimatePresence>
      </div>
      <div className="welcome-board-footer"><Icon name="shield" className="size-4" />Posts from your community</div>
    </motion.section>
    <motion.div className="welcome-floating-icon floating-chat" aria-hidden="true"
      initial={reduced ? false : { opacity: 0, y: 24, rotate: 18 }} animate={{ opacity: 1, y: 0, rotate: 9 }}
      transition={{ duration: reduced ? 0 : 0.8, delay: reduced ? 0 : 0.4 }}>
      <Icon name="chat" className="size-8" /><span className="welcome-chat-check"><Icon name="check" className="size-3" /></span>
    </motion.div>
  </div>
}
