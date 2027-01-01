// npm run --silent kitchens > trials/kitchens-results.md
// A quick smoke run uses the same policies with a smaller matched budget.
import { availableParallelism } from 'node:os'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { cohorts, pool, practice, practiceDeals, type Fit } from './kitchen-fit.ts'
import { simulate, seasons, type Panel } from './kitchen-cups.ts'
import { report } from './kitchen-report.ts'

const quick = process.argv.includes('quick')
const trials = quick ? 2 : cohorts
const deals = quick ? 6 : practiceDeals
const count = quick ? 16 : seasons

// Training and evaluation are deterministic by cohort. Gather results
// in index order even when running on a different number of cores.
async function batches<T>(label: string, input: (index: number) => object) {
  const results: T[] = []
  let next = 0
  async function run() {
    while (next < trials) {
      const index = next++
      results[index] = await new Promise<T>((resolve, reject) => {
        const worker = new Worker(new URL(import.meta.url), { workerData: { index, ...input(index) } })
        worker.once('message', resolve)
        worker.once('error', reject)
        worker.once('exit', (code) => {
          if (code) reject(new Error('Trial worker failed with code ' + code))
        })
      })
      console.error(label + ' cohort ' + (index + 1) + ' of ' + trials)
    }
  }
  await Promise.all(Array.from({ length: Math.min(trials, 4, availableParallelism()) }, run))
  return results
}

if (isMainThread) {
  const fits = await batches<Fit>('Trained', () => ({ deals }))
  const pooled = pool(fits)
  const panels = await batches<Panel>('Scored', (index) => ({ fit: fits[index], pooled, count }))
  console.log(report(panels, deals))
} else {
  const job = workerData
  parentPort!.postMessage(
    job.fit ? simulate(job.fit, job.index, job.count, job.pooled) : practice(job.index, job.deals),
  )
}
