(async ()=>{
  const fetch = globalThis.fetch || (await import('node-fetch')).default;
  const subsRes = await fetch('http://localhost:3001/subjects');
  const subs = await subsRes.json();
  const out = [];
  for (const s of subs){
    const tutors = await (await fetch(`http://localhost:3001/subjects/${s.id}/tutors`)).json();
    const resources = await (await fetch(`http://localhost:3001/subjects/${s.id}/resources`)).json();
    out.push({ subject: s, tutors, resources });
  }
  console.log(JSON.stringify(out, null, 2));
})();
