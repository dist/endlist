// A path switch may change the reading order, never the subject or host state.
export function move(book,place,listId,topicId=place.topic){
  const list=book.lists.find(l=>l.id===listId)
  if(!list?.topics.some(t=>t.id===topicId))throw new RangeError('This topic is absent from that list')
  return {...place,list:listId,topic:topicId}
}
export function view(book,place){
  const list=book.lists.find(l=>l.id===place.list)
  const topic=book.topics.find(t=>t.id===place.topic)
  const note=topic.notes.find(n=>n.by===list.title)??topic.notes[0]
  return {list,topic,note}
}
