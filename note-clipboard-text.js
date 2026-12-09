/* Read saved note structure independently of theme layout or card truncation. */
(() => {
  if(window.CEPNoteClipboardText)return;
  const blocks=new Set(['DIV','P','LI','UL','OL','BLOCKQUOTE','PRE','H1','H2','H3','H4','H5','H6','SECTION']);
  function read(source,{tableSeparator='\t'}={}){
    let root=source;
    if(typeof source==='string'){const template=document.createElement('template');template.innerHTML=source;root=template.content;}
    if(!root)return '';
    function children(parent){
      let text='';
      for(const node of parent.childNodes){
        if(node.nodeType===3){text+=node.nodeValue;continue;}
        if(node.nodeType!==1||node.matches('script,style,button,input,textarea,select,svg,.email-copy-status,.copy-feedback-layer,.cep-table-preview-footer'))continue;
        if(node.tagName==='BR'){text+='\n';continue;}
        if(node.tagName==='TABLE'){
          const rows=[...node.rows].map(row=>[...row.cells].map(cell=>children(cell).replace(/^\n+|\n+$/g,'')).join(tableSeparator));
          if(text&&!text.endsWith('\n'))text+='\n';
          text+=rows.join('\n')+'\n';continue;
        }
        const value=children(node),block=blocks.has(node.tagName);
        if(block&&text&&!text.endsWith('\n'))text+='\n';
        text+=value;
        if(block&&(!value||!text.endsWith('\n')))text+='\n';
      }
      return text;
    }
    return children(root).replace(/\r\n?/g,'\n').replace(/\u00a0/g,' ').replace(/^\n+|\n+$/g,'');
  }
  window.CEPNoteClipboardText=Object.freeze({read});
})();
