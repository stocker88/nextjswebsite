export type ThreadNode<T>={comment:T;replies:ThreadNode<T>[]};
// Keep server order within each conversation; reconnect replies as pages arrive.
export function commentThreads<T extends {id:string;parentId?:string|null}>(comments:T[]):ThreadNode<T>[] {
 const nodes=new Map<string,ThreadNode<T>>();
 for(const comment of comments)if(!nodes.has(comment.id))nodes.set(comment.id,{comment,replies:[]});
 const roots:ThreadNode<T>[]=[];
 for(const node of Array.from(nodes.values())){
  const parent=nodes.get(node.comment.parentId||'');
  let cursor=parent;const seen=new Set([node.comment.id]);let cycle=false;
  while(cursor){if(seen.has(cursor.comment.id)){cycle=true;break;}seen.add(cursor.comment.id);cursor=nodes.get(cursor.comment.parentId||'');}
  if(parent&&!cycle)parent.replies.push(node);else roots.push(node);
 }
 return roots;
}
