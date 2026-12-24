import { mountCourt } from './courtyard'

self.onmessage = ({data}) => {
  const update = mountCourt(data.canvas, {dataset:{state:'intro'}}, {
    introductionOnly:true, remote:data.view,
  })
  self.onmessage = event => update(event.data)
}
