export default function App() {
  return (
    <>
      <header>
        <div className="brand">VDC<small style={{fontSize:10,marginLeft:6,opacity:.6}}>India</small></div>
        <nav className="nav">
          <a href="#community">Community</a>
          <a href="#philosophy">Philosophy</a>
          <a href="#focus">Focus</a>
          <a href="#india">India</a>
          <a href="https://discord.gg/e5uPQDXSSk" target="_blank" rel="noreferrer">Join ↗</a>
        </nav>
      </header>
      <main>
        <section className="hero">
          <span style={{fontSize:12,letterSpacing:'.2em',textTransform:'uppercase',color:'var(--muted)'}}>Vasudev Developer Community</span>
          <h1>From ideas to innovation.</h1>
          <p>An independent, community-driven developer network for builders, students, researchers and founders across India.</p>
          <a className="btn" href="https://discord.gg/e5uPQDXSSk" target="_blank" rel="noreferrer">Join the community ↗</a>
        </section>
        <section id="community">
          <h2>Community</h2>
          <p style={{color:'var(--muted)',maxWidth:700}}>A network of people who learn, build and grow together — independent and community-driven.</p>
          <div className="grid">
            {['Builders','Students','Researchers','Founders'].map(t=>(
              <div className="card" key={t}><h3>{t}</h3><p style={{color:'var(--muted)'}}>People who make things, together.</p></div>
            ))}
          </div>
        </section>
        <section id="philosophy">
          <h2>Philosophy</h2>
          <p style={{color:'var(--muted)',maxWidth:700}}>विचारात् आविष्कारम् — From thought to invention. We believe in shipping, sharing and lifting each other.</p>
        </section>
        <section id="focus">
          <h2>Focus</h2>
          <div className="grid">
            {['AI & ML','Web & Mobile','Open Source','Research'].map(t=>(
              <div className="card" key={t}><h3>{t}</h3><p style={{color:'var(--muted)'}}>Deep work across modern stacks.</p></div>
            ))}
          </div>
        </section>
        <section id="india">
          <h2>India</h2>
          <p style={{color:'var(--muted)',maxWidth:700}}>Built for and by developers across India — independent, inclusive, and growing.</p>
        </section>
        <section id="join">
          <h2>Join us</h2>
          <a className="btn" href="https://discord.gg/e5uPQDXSSk" target="_blank" rel="noreferrer">Join the community ↗</a>
        </section>
      </main>
      <footer>© VDC — Vasudev Developer Community · A Vasudev AI initiative</footer>
    </>
  )
}
