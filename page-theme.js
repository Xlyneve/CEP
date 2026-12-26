// Home's tool dialog supplies its own title and navigation.
(() => {
  if (window.parent === window || new URLSearchParams(location.search).get('homeEmbed') !== 'tool') return;

  const style = document.createElement('style');
  style.textContent = `
    html body > :is(header, .header, .cep-sign-out-light) { display: none !important; }
    html body { padding-top: 12px !important; }
    @layer home-tool-canvas {
      /* Override themed page backgrounds so Home is visible between tool cards. */
      html, body {
        background: transparent !important;
        scrollbar-width: none !important;
      }
      html::-webkit-scrollbar, body::-webkit-scrollbar { display: none !important; }
      html:not(.cep-auth-pending)::before, html::after, body::before, body::after {
        content: none !important;
      }
    }
    html body > #searchBox { position: static; display: block; margin: 0 0 12px auto; max-width: 100%; }
  `;
  document.head.append(style);

  // The vaccine search lives in its masthead on the full page.
  document.addEventListener('DOMContentLoaded', () => {
    const search = document.querySelector('body > .header > #searchBox');
    if (search) search.parentElement.before(search);
  }, { once: true });
})();

// Presentation only: the first logical line is the chat note title.
window.decorateCepChatNoteTitle = function(root) {
  if (!root) return;
  if(root.querySelector('.cep-chat-note-title')){window.refreshCepChatTitlePalette?.(root);return root.querySelector('.cep-chat-note-title');}
  let container=root;
  const meaningful=node=>node.nodeType===3?!!node.textContent.trim():node.nodeType===1&&!!node.textContent.trim();
  let first=[...container.childNodes].find(meaningful);
  while(first?.nodeType===1 && first.matches('div,p,h1,h2,h3,h4,h5,h6')) {
    container=first; first=[...container.childNodes].find(meaningful);
  }
  if(!first || first.nodeType===1&&first.matches('table,ul,ol,img,video,iframe'))return;
  const walker=document.createTreeWalker(container,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);
  walker.currentNode=first;
  let node=first,boundary=null,offset=0;
  do {
    if(node.nodeType===1 && node.matches('br,div,p,h1,h2,h3,h4,h5,h6,table,ul,ol')){boundary=node;break;}
    if(node.nodeType===3 && node.textContent.includes('\n')){boundary=node;offset=node.textContent.indexOf('\n');break;}
  } while(node=walker.nextNode());
  if(!boundary && container!==root){container.classList.add('cep-chat-note-title');window.refreshCepChatTitlePalette?.(root);return container;}
  const range=document.createRange();range.setStartBefore(first);
  if(boundary?.nodeType===3)range.setEnd(boundary,offset);
  else if(boundary)range.setEndBefore(boundary);
  else range.setEnd(container,container.childNodes.length);
  if(!range.toString().trim())return;
  const title=document.createElement('div');title.className='cep-chat-note-title';
  title.append(range.extractContents());range.insertNode(title);
  if(boundary?.nodeType===1 && boundary.tagName==='BR')boundary.remove();
  else if(boundary?.nodeType===3)boundary.textContent=boundary.textContent.replace(/^\n/,'');
  window.refreshCepChatTitlePalette?.(root);
  return title;
};

// If a title blends into its card, use a distinct colour from that theme's palette.
window.refreshCepChatTitlePalette = function(root) {
  const surface=root?.matches?.('.chatBubble,.cep-source-chat')?root:root?.closest?.('.chatBubble,.cep-source-chat');
  const title=surface?.querySelector('.cep-chat-note-title');
  if(!title || !window.getCepThemePalette)return;
  title.style.removeProperty('--cep-chat-title-fill');title.style.removeProperty('--cep-chat-title-ink');
  delete title.dataset.cepTitlePaletteEdge;
  const rgb=value=>{
    const hex=String(value).trim().match(/^#([0-9a-f]{6})$/i);
    if(hex)return [0,2,4].map(i=>parseInt(hex[1].slice(i,i+2),16));
    const match=String(value).match(/rgba?\(([^)]+)\)/);
    return match?match[1].split(/[,\s/]+/).filter(Boolean).slice(0,3).map(Number):null;
  };
  const style=getComputedStyle(surface),fill=rgb(getComputedStyle(title).backgroundColor);
  const body=style.backgroundColor==='rgba(0, 0, 0, 0)' ? rgb(style.backgroundImage)||rgb(style.getPropertyValue('--clinical-panel')) : rgb(style.backgroundColor);
  if(!fill||!body)return;
  const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
  if(distance(fill,body)>=45)return;
  const palette=window.getCepThemePalette();
  const options=palette.map(colour=>({colour,value:rgb(colour.solid)})).filter(item=>item.value);
  options.sort((a,b)=>distance(b.value,body)-distance(a.value,body));
  const best=options[0];
  let selected=fill;
  if(best && distance(best.value,body)>distance(fill,body)+5){
    title.style.setProperty('--cep-chat-title-fill',best.colour.solid);
    title.style.setProperty('--cep-chat-title-ink',best.colour.ink);
    selected=best.value;
  }
  if(distance(selected,body)<45)title.dataset.cepTitlePaletteEdge='true';
};
window.addEventListener('cep-theme-css-ready',()=>{
  document.querySelectorAll('.message.bot .chatBubble,.cep-source-chat').forEach(window.refreshCepChatTitlePalette);
});

(function () {
  "use strict";
  const themeAssetBase = new URL(".", document.currentScript?.src || location.href);

  // Consultation Templates keeps its own design regardless of the Home theme.
  if ((location.pathname.split("/").pop() || "").toLowerCase() === "rncnp.html") return;

  const retroPopPalette = [{"rgb":"242, 212, 106","solid":"#f2d46a","ink":"#25232b","outline":"#25232b"},{"rgb":"103, 201, 197","solid":"#67c9c5","ink":"#25232b","outline":"#25232b"},{"rgb":"197, 178, 221","solid":"#c5b2dd","ink":"#25232b","outline":"#25232b"},{"rgb":"231, 185, 205","solid":"#e7b9cd","ink":"#25232b","outline":"#25232b"}];
  const pastelWindowsPalette = [
    {rgb:"250, 207, 207",solid:"#facfcf",ink:"#33322f"},
    {rgb:"201, 244, 231",solid:"#c9f4e7",ink:"#33322f"},
    {rgb:"226, 201, 245",solid:"#e2c9f5",ink:"#33322f"},
    {rgb:"255, 237, 182",solid:"#ffedb6",ink:"#33322f"},
    {rgb:"189, 229, 231",solid:"#bde5e7",ink:"#33322f"}
  ];
  const pastelDesktopPalette = [{"rgb":"240, 203, 214","solid":"#f0cbd6","ink":"#40394c"},{"rgb":"215, 204, 239","solid":"#d7ccef","ink":"#40394c"},{"rgb":"203, 223, 238","solid":"#cbdfee","ink":"#40394c"},{"rgb":"243, 223, 170","solid":"#f3dfaa","ink":"#40394c"},{"rgb":"232, 224, 241","solid":"#e8e0f1","ink":"#40394c"}];
  const creamColourPalette = [{"rgb":"189, 166, 220","solid":"#bda6dc","ink":"#343943","outline":"#343943"},{"rgb":"244, 214, 111","solid":"#f4d66f","ink":"#343943","outline":"#343943"},{"rgb":"143, 207, 192","solid":"#8fcfc0","ink":"#343943","outline":"#343943"},{"rgb":"237, 177, 158","solid":"#edb19e","ink":"#343943","outline":"#343943"},{"rgb":"169, 188, 234","solid":"#a9bcea","ink":"#343943","outline":"#343943"}];
  const paperPlannerPalette = [{"rgb":"255, 230, 107","solid":"#ffe66b","ink":"#1c2427","outline":"#1c2427"},{"rgb":"255, 177, 118","solid":"#ffb176","ink":"#1c2427","outline":"#1c2427"},{"rgb":"245, 140, 187","solid":"#f58cbb","ink":"#1c2427","outline":"#1c2427"},{"rgb":"158, 226, 203","solid":"#9ee2cb","ink":"#1c2427","outline":"#1c2427"},{"rgb":"143, 197, 246","solid":"#8fc5f6","ink":"#1c2427","outline":"#1c2427"}];
  const mintDesktopPalette = [
    {rgb:"242, 209, 208",solid:"#f2d1d0",ink:"#33362e"},
    {rgb:"184, 224, 218",solid:"#b8e0da",ink:"#33362e"},
    {rgb:"243, 194, 168",solid:"#f3c2a8",ink:"#33362e"},
    {rgb:"244, 215, 149",solid:"#f4d795",ink:"#33362e"},
    {rgb:"193, 228, 202",solid:"#c1e4ca",ink:"#33362e"}
  ];
  const lavenderInkPalette = [
    {rgb:"241, 236, 221",solid:"#f1ecdd",ink:"#30322a"},
    {rgb:"194, 172, 208",solid:"#c2acd0",ink:"#30322a"},
    {rgb:"245, 239, 223",solid:"#f5efdf",ink:"#30322a"},
    {rgb:"233, 225, 210",solid:"#e9e1d2",ink:"#30322a"}
  ];
  const softSpectrumPalette = [
    {rgb:"241, 169, 234",solid:"#f1a9ea",ink:"#20242a"},
    {rgb:"189, 203, 241",solid:"#bdcbf1",ink:"#20242a"},
    {rgb:"174, 232, 242",solid:"#aee8f2",ink:"#20242a"},
    {rgb:"255, 224, 119",solid:"#ffe077",ink:"#20242a"},
    {rgb:"255, 255, 255",solid:"#ffffff",ink:"#20242a"}
  ];
  const originalPalette = [
    { rgb: "229, 203, 204", solid: "#e5cbcc", ink: "#39190f" },
    { rgb: "211, 224, 223", solid: "#d3e0df", ink: "#39190f" },
    { rgb: "225, 226, 195", solid: "#e1e2c3", ink: "#39190f" },
    { rgb: "239, 237, 232", solid: "#efede8", ink: "#39190f" },
    { rgb: "219, 158, 131", solid: "#db9e83", ink: "#39190f" },
  ];

  const berryPalette = [
    { rgb: "104, 0, 68", solid: "#680044", ink: "#ffffff" },
    { rgb: "232, 101, 152", solid: "#e86598", ink: "#303039" },
    { rgb: "217, 190, 220", solid: "#d9bedc", ink: "#303039" },
    { rgb: "255, 253, 252", solid: "#fffdfc", ink: "#303039" },
    { rgb: "255, 184, 46", solid: "#ffb82e", ink: "#303039" },
  ];

  const autumnPalette = [
    { rgb: "207, 177, 196", solid: "#cfb1c4", ink: "#30272e" },
    { rgb: "235, 231, 229", solid: "#ebe7e5", ink: "#30272e" },
    { rgb: "168, 136, 153", solid: "#a88899", ink: "#30272e" },
    { rgb: "178, 148, 148", solid: "#b29494", ink: "#30272e" },
    { rgb: "189, 176, 199", solid: "#bdb0c7", ink: "#30272e" },
    { rgb: "208, 155, 112", solid: "#d09b70", ink: "#30272e" },
  ];

  const hoyaPalette = [
    {rgb:"223, 200, 205",solid:"#dfc8cd",ink:"#403b3e",outline:"#c9b4bb"},
    {rgb:"209, 229, 229",solid:"#d1e5e5",ink:"#403b3e",outline:"#b9cfcf"},
    {rgb:"241, 237, 231",solid:"#f1ede7",ink:"#403b3e",outline:"#d9d0c7"},
    {rgb:"237, 214, 200",solid:"#edd6c8",ink:"#403b3e",outline:"#d5beaf"},
    {rgb:"202, 214, 225",solid:"#cad6e1",ink:"#403b3e",outline:"#b1c1d0"},
    {rgb:"220, 227, 213",solid:"#dce3d5",ink:"#403b3e",outline:"#c3cebb"}
  ];

  const lakeMistPalette = [
    { rgb: "191, 198, 198", solid: "#bfc6c6", ink: "#443d35" },
    { rgb: "243, 242, 237", solid: "#f3f2ed", ink: "#443d35" },
    { rgb: "219, 202, 208", solid: "#dbcad0", ink: "#443d35" },
    { rgb: "68, 61, 53", solid: "#443d35", ink: "#ffffff" },
    { rgb: "214, 207, 202", solid: "#d6cfca", ink: "#443d35" },
    { rgb: "162, 172, 158", solid: "#a2ac9e", ink: "#443d35" },
  ];

  const palmSpringsPalette = [
    { rgb: "225, 209, 166", solid: "#e1d1a6", ink: "#263333" },
    { rgb: "177, 191, 193", solid: "#b1bfc1", ink: "#263333" },
    { rgb: "229, 205, 200", solid: "#e5cdc8", ink: "#263333" },
    { rgb: "199, 213, 199", solid: "#c7d5c7", ink: "#263333" },
  ];

  const quietStonePalette = [
    { rgb: "57, 56, 49", solid: "#393831", ink: "#ffffff" },
    { rgb: "234, 234, 234", solid: "#eaeaea", ink: "#393831" },
    { rgb: "184, 174, 168", solid: "#b8aea8", ink: "#393831" },
    { rgb: "220, 207, 193", solid: "#dccfc1", ink: "#393831" },
    { rgb: "240, 239, 230", solid: "#f0efe6", ink: "#393831" },
    { rgb: "198, 201, 210", solid: "#c6c9d2", ink: "#393831" },
  ];

  const anatomyPalette = [
    { rgb: "250, 242, 232", solid: "#faf2e8", ink: "#22211f" },
    { rgb: "34, 33, 31", solid: "#22211f", ink: "#ffffff" },
    { rgb: "170, 162, 151", solid: "#aaa297", ink: "#22211f" },
    { rgb: "246, 182, 63", solid: "#f6b63f", ink: "#22211f" },
    { rgb: "232, 220, 205", solid: "#e8dccd", ink: "#22211f" },
  ];

  const sculptedPalette = [
    { rgb: "162, 136, 183", solid: "#a288b7", ink: "#ffffff" },
    { rgb: "109, 175, 191", solid: "#6dafbf", ink: "#39353a" },
    { rgb: "186, 146, 141", solid: "#ba928d", ink: "#39353a" },
    { rgb: "205, 178, 203", solid: "#cdb2cb", ink: "#39353a" },
    { rgb: "183, 189, 180", solid: "#b7bdb4", ink: "#39353a" },
  ];


  const pastelJumperPalette = [
    { rgb: "185, 166, 210", solid: "#b9a6d2", ink: "#393644" },
    { rgb: "231, 161, 161", solid: "#e7a1a1", ink: "#393644" },
    { rgb: "241, 237, 207", solid: "#f1edcf", ink: "#393644" },
    { rgb: "216, 203, 231", solid: "#d8cbe7", ink: "#393644" },
    { rgb: "250, 246, 229", solid: "#faf6e5", ink: "#393644" },
  ];

  // Soft sage, powder blue, lavender, blush and cream from the mindful palette.
  const mintCeramicPalette = [
    { rgb:"223, 232, 225", solid:"#dfe8e1", ink:"#353c38" },
    { rgb:"221, 232, 241", solid:"#dde8f1", ink:"#353c38" },
    { rgb:"230, 224, 239", solid:"#e6e0ef", ink:"#353c38" },
    { rgb:"240, 225, 229", solid:"#f0e1e5", ink:"#353c38" },
    { rgb:"242, 239, 217", solid:"#f2efd9", ink:"#353c38" },
    { rgb:"250, 250, 247", solid:"#fafaf7", ink:"#353c38" },
  ];
  const softStonePalette = [
    { rgb:"225, 226, 230", solid:"#e1e2e6", ink:"#303238" },
  ];
  const popBoardPalette = [
    {rgb:"180, 226, 247",solid:"#b4e2f7",ink:"#151515",outline:"#151515"},
    {rgb:"216, 204, 249",solid:"#d8ccf9",ink:"#151515",outline:"#151515"},
    {rgb:"250, 200, 228",solid:"#fac8e4",ink:"#151515",outline:"#151515"},
    {rgb:"192, 242, 97",solid:"#c0f261",ink:"#151515",outline:"#151515"},
    {rgb:"255, 179, 98",solid:"#ffb362",ink:"#151515",outline:"#151515"}
  ];
  const studioPopPalette = [
    {rgb:"246, 233, 224",solid:"#f6e9e0",ink:"#171717",outline:"#171717"},
    {rgb:"239, 154, 204",solid:"#ef9acc",ink:"#171717",outline:"#171717"},
    {rgb:"200, 189, 223",solid:"#c8bddf",ink:"#171717",outline:"#171717"},
    {rgb:"245, 173, 0",solid:"#f5ad00",ink:"#171717",outline:"#171717"}
  ];
  const pastelFolioPalette = [
    {rgb:"232, 226, 255",solid:"#e8e2ff",ink:"#232229",outline:"#56515f"},
    {rgb:"241, 252, 225",solid:"#f1fce1",ink:"#232229",outline:"#56515f"},
    {rgb:"252, 227, 246",solid:"#fce3f6",ink:"#232229",outline:"#56515f"},
    {rgb:"225, 244, 252",solid:"#e1f4fc",ink:"#232229",outline:"#56515f"}
  ];
  const lemonInkPalette = [
    {rgb:"249, 220, 228",solid:"#f9dce4",ink:"#211591",outline:"#211591"},
    {rgb:"255, 255, 221",solid:"#ffffdd",ink:"#211591",outline:"#211591"},
    {rgb:"255, 234, 105",solid:"#ffea69",ink:"#211591",outline:"#211591"},
    {rgb:"33, 21, 145",solid:"#211591",ink:"#ffffdd",outline:"#211591"}
  ];
  const moonClayPalette = [
    { rgb:"232, 232, 232", solid:"#e8e8e8", ink:"#48434d" },
    { rgb:"199, 180, 214", solid:"#c7b4d6", ink:"#48434d" },
    { rgb:"232, 183, 194", solid:"#e8b7c2", ink:"#48434d" },
    { rgb:"237, 203, 183", solid:"#edcbb7", ink:"#48434d" },
    { rgb:"241, 227, 189", solid:"#f1e3bd", ink:"#48434d" },
  ];
  const porcelainPalette = [
    { rgb:"233, 233, 225", solid:"#e9e9e1", ink:"#353833" },
  ];
  const frostOutlinePalette = [
    {rgb:"213, 224, 232",solid:"#d5e0e8",ink:"#34434f",outline:"rgba(55,158,233,.48)"},
    {rgb:"213, 224, 232",solid:"#d5e0e8",ink:"#34434f",outline:"rgba(102,186,240,.5)"},
    {rgb:"213, 224, 232",solid:"#d5e0e8",ink:"#34434f",outline:"rgba(180,82,201,.4)"},
    {rgb:"213, 224, 232",solid:"#d5e0e8",ink:"#34434f",outline:"rgba(42,175,193,.48)"}
  ];
  const pearlSilverPalette = [{rgb:"250, 250, 247",solid:"#fafaf7",ink:"#373d44"}];
  const lavenderGlassPalette = [{rgb:"234, 236, 243",solid:"#eaecf3",ink:"#44335d"}];
  const greyLavenderPalette = [{rgb:"240, 239, 245",solid:"#f0eff5",ink:"#44335d"}];
  const opalPearlPalette = [
    {rgb:"232, 241, 244",solid:"#e8f1f4",ink:"#35424d"},
    {rgb:"244, 232, 236",solid:"#f4e8ec",ink:"#35424d"},
    {rgb:"239, 236, 246",solid:"#efecf6",ink:"#35424d"},
    {rgb:"247, 243, 229",solid:"#f7f3e5",ink:"#35424d"}
  ];
  const pastelRosePalette = [
    {rgb:"243, 205, 212",solid:"#f3cdd4",ink:"#3c3037"},
    {rgb:"223, 234, 241",solid:"#dfeaf1",ink:"#3c3037"},
    {rgb:"248, 225, 190",solid:"#f8e1be",ink:"#3c3037"},
    {rgb:"248, 170, 128",solid:"#f8aa80",ink:"#3c3037"},
    {rgb:"206, 138, 159",solid:"#ce8a9f",ink:"#3c3037"}
  ];
  // Warm matte ivory, with the reference's restrained blush, sage, ochre and plum edges.
  const warmIvoryPalette = [
    {rgb:"237, 229, 218",solid:"#ede5da",ink:"#37352f",outline:"#baa997"},
    {rgb:"238, 226, 222",solid:"#eee2de",ink:"#37352f",outline:"#c4a09b"},
    {rgb:"229, 231, 220",solid:"#e5e7dc",ink:"#37352f",outline:"#a5ae96"},
    {rgb:"239, 232, 213",solid:"#efe8d5",ink:"#37352f",outline:"#c2aa73"},
    {rgb:"232, 224, 224",solid:"#e8e0e0",ink:"#37352f",outline:"#af969c"}
  ];
  const cloudGlassPalette = [
    {rgb:"233, 237, 249",solid:"#e9edf9",ink:"#273047",outline:"#ffffff"},
    {rgb:"234, 230, 250",solid:"#eae6fa",ink:"#273047",outline:"#ffffff"},
    {rgb:"228, 238, 249",solid:"#e4eef9",ink:"#273047",outline:"#ffffff"},
    {rgb:"245, 233, 237",solid:"#f5e9ed",ink:"#273047",outline:"#ffffff"},
    {rgb:"231, 240, 241",solid:"#e7f0f1",ink:"#273047",outline:"#ffffff"}
  ];
  const midnightGlassPalette = [
    {rgb:"37, 47, 59",solid:"#252f3b",ink:"#e9edf5",outline:"#56cde5"},
    {rgb:"45, 40, 59",solid:"#2d283b",ink:"#e9edf5",outline:"#9c70e0"},
    {rgb:"35, 47, 52",solid:"#232f34",ink:"#e9edf5",outline:"#64c9d7"},
    {rgb:"42, 43, 57",solid:"#2a2b39",ink:"#e9edf5",outline:"#8d84d8"},
    {rgb:"38, 44, 53",solid:"#262c35",ink:"#e9edf5",outline:"#669dcd"}
  ];
  // Matte clay relief: sampled lavender, apricot, ivory and warm stone.
  const clayReliefPalette = [
    {rgb:"183, 166, 189",solid:"#b7a6bd",ink:"#3e3536",outline:"#a493ab"},
    {rgb:"216, 191, 174",solid:"#d8bfae",ink:"#3e3536",outline:"#bfaa9b"},
    {rgb:"236, 232, 225",solid:"#ece8e1",ink:"#3e3536",outline:"#d1c8be"},
    {rgb:"179, 165, 155",solid:"#b3a59b",ink:"#3e3536",outline:"#9d9087"},
    {rgb:"203, 197, 192",solid:"#cbc5c0",ink:"#3e3536",outline:"#b4aaa3"}
  ];
  const blushMarblePalette = [
    {rgb:"227, 196, 200",solid:"#e3c4c8",ink:"#403b40",outline:"#bea1a8"},
    {rgb:"242, 239, 234",solid:"#f2efea",ink:"#403b40",outline:"#c4bbb0"},
    {rgb:"194, 197, 198",solid:"#c2c5c6",ink:"#403b40",outline:"#9fa7aa"},
    {rgb:"214, 204, 202",solid:"#d6ccca",ink:"#403b40",outline:"#b8a9a7"},
    {rgb:"232, 214, 211",solid:"#e8d6d3",ink:"#403b40",outline:"#c5aaa6"}
  ];
  const oysterMistPalette = [
    {rgb:"129, 130, 99",solid:"#818263",ink:"#15180f",outline:"#6d7053"},
    {rgb:"194, 195, 149",solid:"#c2c395",ink:"#15180f",outline:"#a3a67c"},
    {rgb:"221, 186, 174",solid:"#ddbaae",ink:"#15180f",outline:"#be9d90"},
    {rgb:"239, 215, 207",solid:"#efd7cf",ink:"#15180f",outline:"#d0b7ad"},
    {rgb:"220, 212, 193",solid:"#dcd4c1",ink:"#15180f",outline:"#beb59f"},
    {rgb:"246, 234, 212",solid:"#f6ead4",ink:"#15180f",outline:"#d6c7aa"},
    {rgb:"255, 251, 243",solid:"#fffbf3",ink:"#15180f",outline:"#dfd8c8"}
  ];
  const colourPopPalette = [
    {rgb:"217, 228, 238",solid:"#d9e4ee",ink:"#74b9af",outline:"#d9e4ee"},
    {rgb:"230, 195, 242",solid:"#e6c3f2",ink:"#3f518f",outline:"#e6c3f2"},
    {rgb:"116, 185, 175",solid:"#74b9af",ink:"#f8f2df",outline:"#74b9af"},
    {rgb:"248, 242, 223",solid:"#f8f2df",ink:"#74b9af",outline:"#f8f2df"},
    {rgb:"190, 223, 244",solid:"#bedff4",ink:"#3f518f",outline:"#bedff4"},
    {rgb:"63, 81, 143",solid:"#3f518f",ink:"#f8f2df",outline:"#3f518f"}
  ];
  const mistSculpturePalette = [
    {rgb:"211, 212, 215",solid:"#d3d4d7",ink:"#303d43",outline:"#9cabad"},
    {rgb:"196, 193, 211",solid:"#c4c1d3",ink:"#303d43",outline:"#aaa9bd"},
    {rgb:"173, 208, 207",solid:"#add0cf",ink:"#303d43",outline:"#9ab9bb"},
    {rgb:"211, 183, 193",solid:"#d3b7c1",ink:"#303d43",outline:"#bda2af"},
    {rgb:"210, 218, 224",solid:"#d2dae0",ink:"#303d43",outline:"#aebdc8"},
    {rgb:"241, 232, 194",solid:"#f1e8c2",ink:"#303d43",outline:"#c6bd96"},
  ];
  const vintagePastelPalette = [{"rgb":"203, 193, 237","solid":"#cbc1ed","ink":"#3d3c53","outline":"#cbc1ed"},{"rgb":"239, 223, 162","solid":"#efdfa2","ink":"#3d3c53","outline":"#efdfa2"},{"rgb":"175, 224, 219","solid":"#afe0db","ink":"#3d3c53","outline":"#afe0db"},{"rgb":"240, 198, 173","solid":"#f0c6ad","ink":"#3d3c53","outline":"#f0c6ad"},{"rgb":"229, 212, 232","solid":"#e5d4e8","ink":"#3d3c53","outline":"#e5d4e8"}];
  const outlinePopPalette = [{rgb:"255, 255, 255",solid:"#ffffff",ink:"#151515",outline:"#151515"},{rgb:"255, 224, 101",solid:"#ffe065",ink:"#151515",outline:"#151515"},{rgb:"72, 190, 218",solid:"#48beda",ink:"#151515",outline:"#151515"}];
  const lavenderMintPalette = [{"rgb":"255, 248, 234","solid":"#fff8ea","ink":"#181818","outline":"#202020"},{"rgb":"197, 190, 245","solid":"#c5bef5","ink":"#181818","outline":"#202020"},{"rgb":"255, 221, 145","solid":"#ffdd91","ink":"#181818","outline":"#202020"},{"rgb":"126, 183, 150","solid":"#7eb796","ink":"#181818","outline":"#202020"}];
  const lilacTaskPalette = [{"rgb":"216, 202, 241","solid":"#d8caf1","ink":"#222225","outline":"#303034"},{"rgb":"198, 231, 233","solid":"#c6e7e9","ink":"#222225","outline":"#303034"},{"rgb":"247, 245, 164","solid":"#f7f5a4","ink":"#222225","outline":"#303034"},{"rgb":"255, 255, 255","solid":"#ffffff","ink":"#222225","outline":"#303034"}];
  const bloomPaperPalette = [{"rgb":"239, 120, 164","solid":"#ef78a4","ink":"#292c25","outline":"#386044"},{"rgb":"217, 201, 169","solid":"#d9c9a9","ink":"#292c25","outline":"#386044"},{"rgb":"180, 199, 170","solid":"#b4c7aa","ink":"#292c25","outline":"#386044"},{"rgb":"231, 184, 191","solid":"#e7b8bf","ink":"#292c25","outline":"#386044"},{"rgb":"211, 209, 175","solid":"#d3d1af","ink":"#292c25","outline":"#386044"}];
  const themeStorageKey = "xlyneve-color-theme";
  const removedThemes = new Set(["retro-pop", "berry", "anatomy", "warm-medley", "colour-pop", "oyster-mist", "blush-marble", "sculpted", "soft-spectrum", "midnight-glass", "frost-outline", "soft-stone"]);
  const deletedThemeStorageKey = "xlyneve-deleted-themes";
  let deletedThemes = new Set();
  try {
    const saved = JSON.parse(localStorage.getItem(deletedThemeStorageKey) || "[]");
    if (Array.isArray(saved)) deletedThemes = new Set(saved.filter(value => typeof value === "string" && value !== "original"));
  } catch {}

  const excludedThemePages = new Set(["biosched1.html", "recalltracker.html"]);

  const pageName = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  const themeIsAllowed = !excludedThemePages.has(pageName);
  let selectedTheme = "original";
  if (themeIsAllowed) {
    try {
      let storedTheme = localStorage.getItem(themeStorageKey);
      if (storedTheme === "ivory-studio") { storedTheme="pastel-folio"; localStorage.setItem(themeStorageKey,storedTheme); }
      if (storedTheme === "aurora") { storedTheme="lemon-ink"; localStorage.setItem(themeStorageKey,storedTheme); }
      if (storedTheme === "blush-charcoal" || storedTheme === "botanical-planner" || storedTheme === "studio-dashboard") { storedTheme = "outline-pop"; localStorage.setItem(themeStorageKey, storedTheme); }
      if (storedTheme === "liquid-glass" || removedThemes.has(storedTheme)) localStorage.removeItem(themeStorageKey);
      if (storedTheme === "bloom-paper" || storedTheme === "retro-pop" || storedTheme === "pastel-windows" || storedTheme === "notebook-pop" || storedTheme === "paper-planner" || storedTheme === "pastel-desktop" || storedTheme === "mint-desktop" || storedTheme === "lavender-ink" || storedTheme === "soft-spectrum" || storedTheme === "lilac-task" || storedTheme === "lavender-mint" || storedTheme === "outline-pop" || storedTheme === "vintage-pastel" || storedTheme === "mist-sculpture" || storedTheme === "colour-pop" || storedTheme === "oyster-mist" || storedTheme === "blush-marble" || storedTheme === "clay-relief" || storedTheme === "moon-clay" || storedTheme === "cloud-glass" || storedTheme === "midnight-glass" || storedTheme === "warm-ivory" || storedTheme === "opal-pearl" || storedTheme === "pastel-rose-5d" || storedTheme === "pastel-rose-recessed" || storedTheme === "lavender-glass" || storedTheme === "grey-lavender" || storedTheme === "pearl-silver" || storedTheme === "frost-outline" || storedTheme === "porcelain" || storedTheme === "lemon-ink" || storedTheme === "pastel-folio" || storedTheme === "studio-pop" || storedTheme === "pop-board" || storedTheme === "soft-stone" || storedTheme === "mint-ceramic" || storedTheme === "berry" || storedTheme === "autumn" || storedTheme === "hoya" || storedTheme === "lake-mist" || storedTheme === "palm-springs" || storedTheme === "quiet-stone" || storedTheme === "anatomy" || storedTheme === "sculpted" || storedTheme === "pastel-jumper") selectedTheme = storedTheme;
    } catch {}
  }
  if (deletedThemes.has(selectedTheme) || removedThemes.has(selectedTheme)) {
    selectedTheme = "original";
    try { localStorage.removeItem(themeStorageKey); } catch {}
  }
  if(selectedTheme === "midnight-glass") {
    const contrastScript=document.createElement('script');
    contrastScript.id="cep-night-note-contrast-script";
    contrastScript.src=new URL('./night-note-contrast.js?v=1',document.currentScript?.src || location.href).href;
    contrastScript.defer=true;document.head.append(contrastScript);
  }
  function paletteForTheme(name) {
    if (name === "bloom-paper") return bloomPaperPalette;
    if (name === "pastel-folio") return pastelFolioPalette;
    if (name === "pop-board") return popBoardPalette;
    if (name === "studio-pop") return studioPopPalette;
    return name === "retro-pop" ? retroPopPalette : name === "pastel-windows" ? pastelWindowsPalette : name === "notebook-pop" ? creamColourPalette : name === "paper-planner" ? paperPlannerPalette : name === "pastel-desktop" ? pastelDesktopPalette : name === "mint-desktop" ? mintDesktopPalette : name === "lavender-ink" ? lavenderInkPalette : name === "soft-spectrum" ? softSpectrumPalette : name === "lilac-task" ? lilacTaskPalette : name === "lavender-mint" ? lavenderMintPalette : name === "outline-pop" ? outlinePopPalette : name === "vintage-pastel" ? vintagePastelPalette : name === "mist-sculpture" ? mistSculpturePalette : name === "colour-pop" ? colourPopPalette : name === "oyster-mist" ? oysterMistPalette : name === "blush-marble" ? blushMarblePalette : name === "clay-relief" ? clayReliefPalette : name === "moon-clay" ? moonClayPalette : name === "cloud-glass" ? cloudGlassPalette : name === "midnight-glass" ? midnightGlassPalette : name === "warm-ivory" ? warmIvoryPalette : name === "opal-pearl" ? opalPearlPalette : (name === "pastel-rose-5d" || name === "pastel-rose-recessed") ? pastelRosePalette : name === "lavender-glass" ? lavenderGlassPalette : name === "grey-lavender" ? greyLavenderPalette : name === "pearl-silver" ? pearlSilverPalette : name === "frost-outline" ? frostOutlinePalette : name === "porcelain" ? porcelainPalette : name === "lemon-ink" ? lemonInkPalette : name === "soft-stone" ? softStonePalette : name === "mint-ceramic" ? (pageName === "home.html" ? mintCeramicPalette.map(color => color.solid === "#dde8f1" ? { rgb:"230, 224, 239", solid:"#e6e0ef", ink:color.ink } : color) : mintCeramicPalette) : name === "pastel-jumper" ? pastelJumperPalette : name === "berry"
    ? berryPalette
    : name === "autumn"
      ? autumnPalette
      : name === "hoya"
        ? hoyaPalette
        : name === "lake-mist"
          ? lakeMistPalette
          : name === "palm-springs"
            ? palmSpringsPalette
            : name === "quiet-stone"
              ? quietStonePalette
              : name === "anatomy"
                ? anatomyPalette
                : name === "sculpted"
                  ? sculptedPalette
      : originalPalette;
  }
  let palette = paletteForTheme(selectedTheme);

  function hash(text) {
    let value = 2166136261;
    for (let index = 0; index < text.length; index += 1) {
      value ^= text.charCodeAt(index);
      value = Math.imul(value, 16777619);
    }
    return value >>> 0;
  }

  const root = document.documentElement;
  let pageColor;
  function applyThemeTokens() {
    pageColor = selectedTheme === "pop-board" ? {rgb:"248, 248, 247",solid:"#f8f8f7",ink:"#151515"} : selectedTheme === "studio-pop" ? {rgb:"246, 233, 224",solid:"#f6e9e0",ink:"#171717"} : selectedTheme === "pastel-folio" ? {rgb:"248, 246, 253",solid:"#f8f6fd",ink:"#232229"} : selectedTheme === "bloom-paper" ? {rgb:"244, 239, 223",solid:"#f4efdf",ink:"#292c25"} : selectedTheme === "notebook-pop" ? {rgb:"255, 250, 241",solid:"#fffaf1",ink:"#343943"} : selectedTheme === "paper-planner" ? {rgb:"247, 244, 233",solid:"#f7f4e9",ink:"#1c2427"} : selectedTheme === "retro-pop" ? {rgb:"243, 223, 161",solid:"#f3dfa1",ink:"#25232b"} : selectedTheme === "lilac-task" ? {rgb:"255, 255, 255",solid:"#ffffff",ink:"#222225"} : selectedTheme === "lavender-mint" ? {rgb:"197, 190, 245",solid:"#c5bef5",ink:"#181818"} : selectedTheme === "outline-pop" ? {rgb:"255, 255, 255",solid:"#ffffff",ink:"#151515"} : selectedTheme === "vintage-pastel" ? vintagePastelPalette[4] : selectedTheme === "mist-sculpture" ? mistSculpturePalette[0] : selectedTheme === "oyster-mist" ? {rgb:"194, 195, 149",solid:"#c2c395",ink:"#15180f"} : selectedTheme === "colour-pop" ? {rgb:"230, 195, 242",solid:"#e6c3f2",ink:"#3f518f"} : palette[hash(pageName) % palette.length];
    for (let i=1;i<=3;i++) root.style.removeProperty(`--cep-palette-color-${i}`);
    palette.slice(0,3).forEach((color,index) => {
      root.style.setProperty(`--cep-palette-color-${index + 1}`,color.solid);
    });
    // Pair palette surfaces of similar brightness so both controls keep readable text.
    const controlLuminance = color => color.rgb.split(',').map(Number).map(v => {v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;}).reduce((sum,v,i) => sum + v * [.2126,.7152,.0722][i],0);
    const controlColors = palette.filter(color => selectedTheme === 'midnight-glass' ? controlLuminance(color) < .2 : controlLuminance(color) >= .3);
    const controlPalette = controlColors.length ? controlColors : palette;
    ['theme','signout'].forEach((name,index) => {
      const first = controlPalette[(index * 2) % controlPalette.length], last = controlPalette[(index * 2 + 1) % controlPalette.length];
      root.style.setProperty('--cep-' + name + '-start',first.solid);
      root.style.setProperty('--cep-' + name + '-end',last.solid);
      root.style.setProperty('--cep-' + name + '-ink',selectedTheme === 'midnight-glass' ? '#e9edf5' : '#25252b');
    });
    if (pageName === "vs.html") root.classList.add("theme-vitals-table");
    // Selected modes use the accent rather than the neutral card surface.
    const searchAccent = selectedTheme === 'original'
      ? [originalPalette[0].solid, originalPalette[0].ink]
      : selectedTheme === 'soft-stone' || selectedTheme === 'porcelain'
        ? [palette[0].ink, '#ffffff']
        : selectedTheme === 'aurora'
          ? ['#c5b0e3', palette[0].ink]
          : [`var(--quick-accent,${palette[0].solid})`, `var(--quick-accent-ink,${palette[0].ink})`];
    root.style.setProperty('--search-mode-selected', searchAccent[0]);
    root.style.setProperty('--search-mode-selected-ink', searchAccent[1]);


    const urgentCarePages = new Set(["anatomicald.html", "face.html", "hand.html", "sha.html", "abdo.html", "spine.html", "lf.html", "urgent_care.html"]);
    if (urgentCarePages.has(pageName)) root.classList.add("theme-urgent-care");
    if (selectedTheme !== "original") root.dataset.xlyneveColorTheme = selectedTheme;
    else delete root.dataset.xlyneveColorTheme;
    root.style.setProperty("--page-header-glass", `rgba(${pageColor.rgb}, 0.78)`);
    root.style.setProperty("--page-header-solid", pageColor.solid);
    root.style.setProperty("--page-header-ink", pageColor.ink);
    // Match the monogram to the contrast already chosen for the theme's header.
    const headerUsesLightInk = selectedTheme === "midnight-glass" || pageColor.ink.toLowerCase() === "#ffffff";
    root.style.setProperty("--page-logo-filter", headerUsesLightInk ? "brightness(0) invert(1)" : "contrast(1.08)");
    root.style.setProperty("--page-logo-opacity", headerUsesLightInk ? "0.96" : "0.85");
    const mastheadBarColors = {
      "bloom-paper":"#f4efdf",
      "notebook-pop":"#fffaf1",
      "paper-planner":"#ffe66b",
      "pastel-desktop":"#d7ccef",
      "retro-pop":"#e4d8ef",
      "lilac-task":"#ffffff",
      "lavender-mint":"#7eb796",
      "outline-pop":"#ffe065",
      "mist-sculpture":"#dfc5ce",
      "vintage-pastel": "linear-gradient(110deg,#cbc1ed,#f0c6ad,#afe0db)",
      "colour-pop": "#e6c3f2",
      "oyster-mist": "#c2c395",
      "blush-marble": "#e3c4c8",
      "clay-relief": "#b7a6bd",
      "moon-clay": "#e8e8e8",
      original: "#596b57",
      "cloud-glass":"#d4dcef",
      "midnight-glass":"#252b35",
      "warm-ivory": "#ded5c8",
      berry: "#680044",
      autumn: "#bdb0c7",
      hoya: "#dfc8cd",
      "lake-mist": "#443d35",
      "palm-springs": "#b1bfc1",
      "quiet-stone": "#393831",
      anatomy: "#22211f",
      sculpted: "#a288b7",
      "mint-ceramic": "#dfe8e1",
      "soft-stone": "#e1e2e6",
      "lavender-glass":"#d8cdec",
      "grey-lavender":"#e8e7ef",
      "pearl-silver":"#e6e8e9",
      "frost-outline":"#d5e0e8",
      porcelain: "#e9e9e1",
      "pop-board": "#ffffff",
      "lemon-ink": "#ffea69"
    };
    root.style.setProperty("--masthead-bar", mastheadBarColors[selectedTheme]);
    root.style.setProperty("--masthead-bar-ink", selectedTheme === "bloom-paper" ? "#292c25" : selectedTheme === "notebook-pop" ? "#343943" : selectedTheme === "paper-planner" ? "#1c2427" : selectedTheme === "pastel-desktop" ? "#40394c" : selectedTheme === "retro-pop" ? "#171717" : selectedTheme === "lilac-task" ? "#222225" : selectedTheme === "lavender-mint" ? "#181818" : ["outline-pop","pop-board"].includes(selectedTheme) ? "#151515" : selectedTheme === "colour-pop" ? "#3f518f" : ["vintage-pastel","mist-sculpture","colour-pop","oyster-mist","palm-springs","autumn","hoya","blush-marble","clay-relief","moon-clay","lavender-glass","grey-lavender","pearl-silver","frost-outline","mint-ceramic","soft-stone","lemon-ink","porcelain"].includes(selectedTheme) ? "#414342" : "#ffffff");
  }
  applyThemeTokens();

  if (selectedTheme === "moon-clay") {
    const link = document.createElement("link");
    link.id = "cep-moon-clay-theme"; link.rel = "stylesheet";
    link.setAttribute("blocking", "render");
    link.href = new URL("moon-clay-theme.css?v=8",document.currentScript?.src || location.href).href;
    document.head.append(link);
  }

  // BEGIN GENERATED THEME_BOOT
  const themeCssVersion = "b79d80057a88";
  const themeBootCss = {"bloom-paper":"html:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"bloom-paper\"]{\n color-scheme:light;--theme-ink:#292c25;--theme-muted-ink:#777464;--refresh-cocoa:#292c25;\n --refresh-rose:#b4c7aa;--refresh-lime:#f4efdf;--refresh-stone:#f4efdf;--refresh-blue:#eae2ce;--refresh-terracotta:#386044;\n --refresh-edge:#292c25;--refresh-depth:4px 4px 0 #292c25;--glass-light:#f4efdf;--glass-edge:#292c25;--glass-shadow:#292c25;\n --quick-panel:#f4efdf;--quick-field:#fffbee;--quick-ink:#292c25;--quick-soft:#eae2ce;--quick-accent:#b4c7aa;--quick-accent-ink:#292c25;--quick-edge:#292c25;\n --clinical-panel:#f4efdf;--clinical-field:#fffbee;--clinical-edge:#292c25;--clinical-accent:#b4c7aa;--clinical-accent-ink:#292c25;\n --homecal-header:#b4c7aa;--homecal-header-ink:#292c25;--homecal-control:#f4efdf;--homecal-control-ink:#292c25;--homecal-header-edge:#292c25;--homecal-today:#d9c9a9;--homecal-today-edge:#292c25;\n --cal-ink:#292c25;--cal-light:#eae2ce;--cal-edge:#292c25;--note-editor-depth:4px 4px 0 #292c25;--note-editor-inset:none;--note-editor-radius:6px;\n --copy-feedback-accent:#386044;--copy-feedback-soft:#eae2ce;--cep-highlight-paper:#d9c9a9;\n}\nhtml:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"bloom-paper\"],html:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"bloom-paper\"] body{background:linear-gradient(35deg,#eae2ce 0 30%,#eae2ce 30% 48%,#eae2ce 48% 78%,#eae2ce 78%) fixed!important;color:#292c25!important;}\nhtml:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"bloom-paper\"] body::before{content:none!important;}\nhtml[data-xlyneve-color-theme=\"bloom-paper\"]:not(#paper-surface):not(#paper-ink):not(#paper-title):not(#paper-grid){--cep-card-surface:#f4efdf;--paper-grid-line:#292c250c;}\nhtml[data-xlyneve-color-theme=\"bloom-paper\"]:not(#paper-surface):not(#paper-ink):not(#paper-title):not(#paper-grid),html[data-xlyneve-color-theme=\"bloom-paper\"]:not(#paper-surface):not(#paper-ink):not(#paper-title):not(#paper-grid) body{background-color:#f4efdf!important;background-image:linear-gradient(var(--paper-grid-line) 1px,transparent 1px),linear-gradient(90deg,var(--paper-grid-line) 1px,transparent 1px)!important;background-size:14px 14px!important;background-attachment:fixed!important;color:#292c25!important;}\nhtml[data-xlyneve-color-theme=\"bloom-paper\"]:not(#paper-surface):not(#paper-ink):not(#paper-title):not(#paper-grid).homecal-embed-today,html[data-xlyneve-color-theme=\"bloom-paper\"]:not(#paper-surface):not(#paper-ink):not(#paper-title):not(#paper-grid).homecal-embed-today body,html[data-xlyneve-color-theme=\"bloom-paper\"]:not(#paper-surface):not(#paper-ink):not(#paper-title):not(#paper-grid).home-notepad-embedded,html[data-xlyneve-color-theme=\"bloom-paper\"]:not(#paper-surface):not(#paper-ink):not(#paper-title):not(#paper-grid).home-notepad-embedded body{background:transparent!important;background-image:none!important;}\nhtml[data-xlyneve-color-theme=\"bloom-paper\"]:not(#bloom-paper-0):not(#bloom-paper-1):not(#bloom-paper-2):not(#bloom-paper-3):not(#bloom-paper-4):not(#bloom-paper-5):not(#bloom-paper-6):not(#bloom-paper-7):not(#bloom-paper-8):not(#bloom-paper-9):not(#bloom-paper-10):not(#bloom-paper-11):not(#bloom-paper-12):not(#bloom-paper-13){--cep-card-surface:#f4efdf;--paper-grid-line:#292c250b;--note-editor-radius:10px;}\nhtml[data-xlyneve-color-theme=\"bloom-paper\"]:not(#bloom-paper-0):not(#bloom-paper-1):not(#bloom-paper-2):not(#bloom-paper-3):not(#bloom-paper-4):not(#bloom-paper-5):not(#bloom-paper-6):not(#bloom-paper-7):not(#bloom-paper-8):not(#bloom-paper-9):not(#bloom-paper-10):not(#bloom-paper-11):not(#bloom-paper-12):not(#bloom-paper-13),html[data-xlyneve-color-theme=\"bloom-paper\"]:not(#bloom-paper-0):not(#bloom-paper-1):not(#bloom-paper-2):not(#bloom-paper-3):not(#bloom-paper-4):not(#bloom-paper-5):not(#bloom-paper-6):not(#bloom-paper-7):not(#bloom-paper-8):not(#bloom-paper-9):not(#bloom-paper-10):not(#bloom-paper-11):not(#bloom-paper-12):not(#bloom-paper-13) body{background-color:#eae2ce!important;background-size:24px 24px!important;}\nhtml[data-xlyneve-color-theme=\"bloom-paper\"]:not(#bloom-paper-0):not(#bloom-paper-1):not(#bloom-paper-2):not(#bloom-paper-3):not(#bloom-paper-4):not(#bloom-paper-5):not(#bloom-paper-6):not(#bloom-paper-7):not(#bloom-paper-8):not(#bloom-paper-9):not(#bloom-paper-10):not(#bloom-paper-11):not(#bloom-paper-12):not(#bloom-paper-13).homecal-embed-today,html[data-xlyneve-color-theme=\"bloom-paper\"]:not(#bloom-paper-0):not(#bloom-paper-1):not(#bloom-paper-2):not(#bloom-paper-3):not(#bloom-paper-4):not(#bloom-paper-5):not(#bloom-paper-6):not(#bloom-paper-7):not(#bloom-paper-8):not(#bloom-paper-9):not(#bloom-paper-10):not(#bloom-paper-11):not(#bloom-paper-12):not(#bloom-paper-13).homecal-embed-today body,html[data-xlyneve-color-theme=\"bloom-paper\"]:not(#bloom-paper-0):not(#bloom-paper-1):not(#bloom-paper-2):not(#bloom-paper-3):not(#bloom-paper-4):not(#bloom-paper-5):not(#bloom-paper-6):not(#bloom-paper-7):not(#bloom-paper-8):not(#bloom-paper-9):not(#bloom-paper-10):not(#bloom-paper-11):not(#bloom-paper-12):not(#bloom-paper-13).home-notepad-embedded,html[data-xlyneve-color-theme=\"bloom-paper\"]:not(#bloom-paper-0):not(#bloom-paper-1):not(#bloom-paper-2):not(#bloom-paper-3):not(#bloom-paper-4):not(#bloom-paper-5):not(#bloom-paper-6):not(#bloom-paper-7):not(#bloom-paper-8):not(#bloom-paper-9):not(#bloom-paper-10):not(#bloom-paper-11):not(#bloom-paper-12):not(#bloom-paper-13).home-notepad-embedded body{background:transparent!important;background-image:none!important;}\nhtml[data-xlyneve-color-theme=\"bloom-paper\"]:not(#bloom-material-0):not(#bloom-material-1):not(#bloom-material-2):not(#bloom-material-3):not(#bloom-material-4):not(#bloom-material-5):not(#bloom-material-6):not(#bloom-material-7):not(#bloom-material-8):not(#bloom-material-9):not(#bloom-material-10):not(#bloom-material-11):not(#bloom-material-12):not(#bloom-material-13):not(#bloom-material-14):not(#bloom-material-15):not(#bloom-material-16):not(#bloom-material-17):not(#bloom-material-18):not(#bloom-material-19){--bloom-grain:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22160%22%20height%3D%22160%22%3E%3Cfilter%20id%3D%22grain%22%3E%3CfeTurbulence%20type%3D%22fractalNoise%22%20baseFrequency%3D%22.78%22%20numOctaves%3D%223%22%20stitchTiles%3D%22stitch%22%2F%3E%3CfeColorMatrix%20type%3D%22saturate%22%20values%3D%220%22%2F%3E%3C%2Ffilter%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20opacity%3D%22.10%22%20filter%3D%22url(%23grain)%22%2F%3E%3C%2Fsvg%3E\");--cep-card-surface:#f8f3e7;--clinical-panel:#f8f3e7;--quick-panel:#f8f3e7;--quick-accent:#ef78a4;--quick-accent-ink:#292c25;--theme-ink:#292c25;--homecal-today:#efb5cb;}\nhtml[data-xlyneve-color-theme=\"bloom-paper\"]:not(#bloom-material-0):not(#bloom-material-1):not(#bloom-material-2):not(#bloom-material-3):not(#bloom-material-4):not(#bloom-material-5):not(#bloom-material-6):not(#bloom-material-7):not(#bloom-material-8):not(#bloom-material-9):not(#bloom-material-10):not(#bloom-material-11):not(#bloom-material-12):not(#bloom-material-13):not(#bloom-material-14):not(#bloom-material-15):not(#bloom-material-16):not(#bloom-material-17):not(#bloom-material-18):not(#bloom-material-19){background-color:#eee7d8!important;background-image:var(--bloom-grain)!important;background-size:160px 160px!important;color:#292c25!important;}\nhtml[data-xlyneve-color-theme=\"bloom-paper\"]:not(#bloom-material-0):not(#bloom-material-1):not(#bloom-material-2):not(#bloom-material-3):not(#bloom-material-4):not(#bloom-material-5):not(#bloom-material-6):not(#bloom-material-7):not(#bloom-material-8):not(#bloom-material-9):not(#bloom-material-10):not(#bloom-material-11):not(#bloom-material-12):not(#bloom-material-13):not(#bloom-material-14):not(#bloom-material-15):not(#bloom-material-16):not(#bloom-material-17):not(#bloom-material-18):not(#bloom-material-19) body{background-color:#eee7d8!important;background-image:var(--bloom-grain)!important;background-size:160px 160px!important;color:#292c25!important;}\nhtml[data-xlyneve-color-theme=\"bloom-paper\"]:not(#bloom-material-0):not(#bloom-material-1):not(#bloom-material-2):not(#bloom-material-3):not(#bloom-material-4):not(#bloom-material-5):not(#bloom-material-6):not(#bloom-material-7):not(#bloom-material-8):not(#bloom-material-9):not(#bloom-material-10):not(#bloom-material-11):not(#bloom-material-12):not(#bloom-material-13):not(#bloom-material-14):not(#bloom-material-15):not(#bloom-material-16):not(#bloom-material-17):not(#bloom-material-18):not(#bloom-material-19).home-notepad-embedded{background:transparent!important;background-image:none!important;}\nhtml[data-xlyneve-color-theme=\"bloom-paper\"]:not(#bloom-material-0):not(#bloom-material-1):not(#bloom-material-2):not(#bloom-material-3):not(#bloom-material-4):not(#bloom-material-5):not(#bloom-material-6):not(#bloom-material-7):not(#bloom-material-8):not(#bloom-material-9):not(#bloom-material-10):not(#bloom-material-11):not(#bloom-material-12):not(#bloom-material-13):not(#bloom-material-14):not(#bloom-material-15):not(#bloom-material-16):not(#bloom-material-17):not(#bloom-material-18):not(#bloom-material-19).home-notepad-embedded body{background:transparent!important;background-image:none!important;}\n","retro-pop":"html[data-xlyneve-color-theme=\"retro-pop\"]:not(#retro-calm-0):not(#retro-calm-1):not(#retro-calm-2):not(#retro-calm-3):not(#retro-calm-4):not(#retro-calm-5):not(#retro-calm-6):not(#retro-calm-7):not(#retro-calm-8):not(#retro-calm-9):not(#retro-calm-10):not(#retro-calm-11):not(#retro-calm-12):not(#retro-calm-13):not(#retro-calm-14):not(#retro-calm-15){\n color-scheme:light;--theme-ink:#25232b;--theme-muted-ink:#69736f;--refresh-cocoa:#25232b;\n --refresh-rose:#67c9c5;--refresh-lime:#ffffff;--refresh-stone:#ffffff;--refresh-blue:#f2d46a;--refresh-terracotta:#387b72;\n --refresh-edge:#b9b1bd;--refresh-depth:0 3px 12px rgba(36,55,49,.06);--glass-light:#ffffff;--glass-edge:#b9b1bd;--glass-shadow:rgba(36,55,49,.06);\n --quick-panel:#ffffff;--quick-field:#f8f9f7;--quick-ink:#25232b;--quick-soft:#d8f0ed;--quick-accent:#67c9c5;--quick-accent-ink:#25232b;--quick-edge:#b9b1bd;\n --clinical-panel:#ffffff;--clinical-field:#f8f9f7;--clinical-edge:#b9b1bd;--clinical-accent:#67c9c5;--clinical-accent-ink:#25232b;\n --homecal-header:#d8f0ed;--homecal-header-ink:#25232b;--homecal-control:#ffffff;--homecal-control-ink:#25232b;--homecal-header-edge:#b9b1bd;--homecal-today:#f2d46a;--homecal-today-edge:#d9cf9b;\n --cal-ink:#25232b;--cal-light:#e8e1ed;--cal-edge:#b9b1bd;--note-editor-depth:0 3px 12px rgba(36,55,49,.06);--note-editor-inset:none;--note-editor-radius:12px;\n --copy-feedback-accent:#387b72;--copy-feedback-soft:#d8f0ed;--cep-highlight-paper:#f2d46a;\n}\nhtml[data-xlyneve-color-theme=\"retro-pop\"]:not(#retro-calm-0):not(#retro-calm-1):not(#retro-calm-2):not(#retro-calm-3):not(#retro-calm-4):not(#retro-calm-5):not(#retro-calm-6):not(#retro-calm-7):not(#retro-calm-8):not(#retro-calm-9):not(#retro-calm-10):not(#retro-calm-11):not(#retro-calm-12):not(#retro-calm-13):not(#retro-calm-14):not(#retro-calm-15),html[data-xlyneve-color-theme=\"retro-pop\"]:not(#retro-calm-0):not(#retro-calm-1):not(#retro-calm-2):not(#retro-calm-3):not(#retro-calm-4):not(#retro-calm-5):not(#retro-calm-6):not(#retro-calm-7):not(#retro-calm-8):not(#retro-calm-9):not(#retro-calm-10):not(#retro-calm-11):not(#retro-calm-12):not(#retro-calm-13):not(#retro-calm-14):not(#retro-calm-15) body{background:#e8e1ed!important;background-image:none!important;color:#25232b!important;}\nhtml[data-xlyneve-color-theme=\"retro-pop\"]:not(#retro-calm-0):not(#retro-calm-1):not(#retro-calm-2):not(#retro-calm-3):not(#retro-calm-4):not(#retro-calm-5):not(#retro-calm-6):not(#retro-calm-7):not(#retro-calm-8):not(#retro-calm-9):not(#retro-calm-10):not(#retro-calm-11):not(#retro-calm-12):not(#retro-calm-13):not(#retro-calm-14):not(#retro-calm-15) body::before,html[data-xlyneve-color-theme=\"retro-pop\"]:not(#retro-calm-0):not(#retro-calm-1):not(#retro-calm-2):not(#retro-calm-3):not(#retro-calm-4):not(#retro-calm-5):not(#retro-calm-6):not(#retro-calm-7):not(#retro-calm-8):not(#retro-calm-9):not(#retro-calm-10):not(#retro-calm-11):not(#retro-calm-12):not(#retro-calm-13):not(#retro-calm-14):not(#retro-calm-15) body::after{content:none!important;display:none!important;background-image:none!important;}\nhtml[data-xlyneve-color-theme=\"retro-pop\"]:not(#retro-calm-0):not(#retro-calm-1):not(#retro-calm-2):not(#retro-calm-3):not(#retro-calm-4):not(#retro-calm-5):not(#retro-calm-6):not(#retro-calm-7):not(#retro-calm-8):not(#retro-calm-9):not(#retro-calm-10):not(#retro-calm-11):not(#retro-calm-12):not(#retro-calm-13):not(#retro-calm-14):not(#retro-calm-15).homecal-embed-today,html[data-xlyneve-color-theme=\"retro-pop\"]:not(#retro-calm-0):not(#retro-calm-1):not(#retro-calm-2):not(#retro-calm-3):not(#retro-calm-4):not(#retro-calm-5):not(#retro-calm-6):not(#retro-calm-7):not(#retro-calm-8):not(#retro-calm-9):not(#retro-calm-10):not(#retro-calm-11):not(#retro-calm-12):not(#retro-calm-13):not(#retro-calm-14):not(#retro-calm-15).homecal-embed-today body,html[data-xlyneve-color-theme=\"retro-pop\"]:not(#retro-calm-0):not(#retro-calm-1):not(#retro-calm-2):not(#retro-calm-3):not(#retro-calm-4):not(#retro-calm-5):not(#retro-calm-6):not(#retro-calm-7):not(#retro-calm-8):not(#retro-calm-9):not(#retro-calm-10):not(#retro-calm-11):not(#retro-calm-12):not(#retro-calm-13):not(#retro-calm-14):not(#retro-calm-15).home-notepad-embedded,html[data-xlyneve-color-theme=\"retro-pop\"]:not(#retro-calm-0):not(#retro-calm-1):not(#retro-calm-2):not(#retro-calm-3):not(#retro-calm-4):not(#retro-calm-5):not(#retro-calm-6):not(#retro-calm-7):not(#retro-calm-8):not(#retro-calm-9):not(#retro-calm-10):not(#retro-calm-11):not(#retro-calm-12):not(#retro-calm-13):not(#retro-calm-14):not(#retro-calm-15).home-notepad-embedded body{background:transparent!important;background-image:none!important;}\n","pastel-windows":"html:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"pastel-windows\"]{\n color-scheme:light;--theme-ink:#33322f;--theme-muted-ink:#6d685f;--refresh-cocoa:#33322f;\n --refresh-rose:#c9f4e7;--refresh-lime:#fbf5e6;--refresh-stone:#fbf5e6;--refresh-blue:#c2e5df;--refresh-terracotta:#76aaa1;\n --refresh-edge:#33322f;--refresh-depth:4px 4px 0 #33322f;--glass-light:#fbf5e6;--glass-edge:#33322f;--glass-shadow:#33322f;\n --quick-panel:#fbf5e6;--quick-field:#fff9ef;--quick-ink:#33322f;--quick-soft:#e3f0dc;--quick-accent:#c9f4e7;--quick-accent-ink:#33322f;--quick-edge:#33322f;\n --clinical-panel:#fbf5e6;--clinical-field:#fff9ef;--clinical-edge:#33322f;--clinical-accent:#c9f4e7;--clinical-accent-ink:#33322f;\n --homecal-header:#c9f4e7;--homecal-header-ink:#33322f;--homecal-control:#fbf5e6;--homecal-control-ink:#33322f;--homecal-header-edge:#33322f;--homecal-today:#c9f4e7;--homecal-today-edge:#33322f;\n --cal-ink:#33322f;--cal-light:#c2e5df;--cal-edge:#33322f;--note-editor-depth:4px 4px 0 #33322f;--note-editor-inset:none;--note-editor-radius:12px;\n --copy-feedback-accent:#76aaa1;--copy-feedback-soft:#e3f0dc;--cep-highlight-paper:#ffedb6;\n}\nhtml:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"pastel-windows\"],html:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"pastel-windows\"] body{background:#c2e5df!important;color:#33322f!important;}\nhtml:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"pastel-windows\"] body::before{content:none!important;}\nhtml.theme-home-glass[data-xlyneve-color-theme=\"pastel-windows\"]:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root,\nhtml.theme-home-glass[data-xlyneve-color-theme=\"pastel-windows\"]:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root body{background:#fbf5e6!important;}\n","mint-desktop":"html:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"mint-desktop\"]{\n color-scheme:light;--theme-ink:#33362e;--theme-muted-ink:#6d685f;--refresh-cocoa:#33362e;\n --refresh-rose:#b8e0da;--refresh-lime:#faf4e4;--refresh-stone:#faf4e4;--refresh-blue:#c4e3db;--refresh-terracotta:#76aaa1;\n --refresh-edge:#33362e;--refresh-depth:4px 4px 0 #33362e;--glass-light:#faf4e4;--glass-edge:#33362e;--glass-shadow:#33362e;\n --quick-panel:#faf4e4;--quick-field:#fff9ed;--quick-ink:#33362e;--quick-soft:#e3f0dc;--quick-accent:#b8e0da;--quick-accent-ink:#33362e;--quick-edge:#33362e;\n --clinical-panel:#faf4e4;--clinical-field:#fff9ed;--clinical-edge:#33362e;--clinical-accent:#b8e0da;--clinical-accent-ink:#33362e;\n --homecal-header:#b8e0da;--homecal-header-ink:#33362e;--homecal-control:#faf4e4;--homecal-control-ink:#33362e;--homecal-header-edge:#33362e;--homecal-today:#b8e0da;--homecal-today-edge:#33362e;\n --cal-ink:#33362e;--cal-light:#c4e3db;--cal-edge:#33362e;--note-editor-depth:4px 4px 0 #33362e;--note-editor-inset:none;--note-editor-radius:12px;\n --copy-feedback-accent:#76aaa1;--copy-feedback-soft:#e3f0dc;--cep-highlight-paper:#f4d795;\n}\nhtml:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"mint-desktop\"],html:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"mint-desktop\"] body{background:linear-gradient(35deg,#c4e3db 0 30%,#f4ead1 30% 48%,#c4e3db 48% 78%,#f4ead1 78%) fixed!important;color:#33362e!important;}\nhtml:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"mint-desktop\"] body::before{content:none!important;}\n","paper-planner":"html:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"paper-planner\"]{\n color-scheme:light;--theme-ink:#1c2427;--theme-muted-ink:#626b59;--refresh-cocoa:#1c2427;\n --refresh-rose:#9ee2cb;--refresh-lime:#f7f4e9;--refresh-stone:#f7f4e9;--refresh-blue:#e2edd5;--refresh-terracotta:#4f8e77;\n --refresh-edge:#1c2427;--refresh-depth:4px 4px 0 #1c2427;--glass-light:#f7f4e9;--glass-edge:#1c2427;--glass-shadow:#1c2427;\n --quick-panel:#f7f4e9;--quick-field:#fffdf5;--quick-ink:#1c2427;--quick-soft:#e2edd5;--quick-accent:#9ee2cb;--quick-accent-ink:#1c2427;--quick-edge:#1c2427;\n --clinical-panel:#f7f4e9;--clinical-field:#fffdf5;--clinical-edge:#1c2427;--clinical-accent:#9ee2cb;--clinical-accent-ink:#1c2427;\n --homecal-header:#9ee2cb;--homecal-header-ink:#1c2427;--homecal-control:#f7f4e9;--homecal-control-ink:#1c2427;--homecal-header-edge:#1c2427;--homecal-today:#ffe66b;--homecal-today-edge:#1c2427;\n --cal-ink:#1c2427;--cal-light:#e2edd5;--cal-edge:#1c2427;--note-editor-depth:4px 4px 0 #1c2427;--note-editor-inset:none;--note-editor-radius:6px;\n --copy-feedback-accent:#4f8e77;--copy-feedback-soft:#e2edd5;--cep-highlight-paper:#ffe66b;\n}\nhtml:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"paper-planner\"],html:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"paper-planner\"] body{background:linear-gradient(35deg,#e2edd5 0 30%,#e2edd5 30% 48%,#e2edd5 48% 78%,#e2edd5 78%) fixed!important;color:#1c2427!important;}\nhtml:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"paper-planner\"] body::before{content:none!important;}\nhtml[data-xlyneve-color-theme=\"paper-planner\"]:not(#paper-surface):not(#paper-ink):not(#paper-title):not(#paper-grid){--cep-card-surface:#f7f4e9;--paper-grid-line:#1c24270c;}\nhtml[data-xlyneve-color-theme=\"paper-planner\"]:not(#paper-surface):not(#paper-ink):not(#paper-title):not(#paper-grid),html[data-xlyneve-color-theme=\"paper-planner\"]:not(#paper-surface):not(#paper-ink):not(#paper-title):not(#paper-grid) body{background-color:#f7f4e9!important;background-image:linear-gradient(var(--paper-grid-line) 1px,transparent 1px),linear-gradient(90deg,var(--paper-grid-line) 1px,transparent 1px)!important;background-size:14px 14px!important;background-attachment:fixed!important;color:#1c2427!important;}\nhtml[data-xlyneve-color-theme=\"paper-planner\"]:not(#paper-surface):not(#paper-ink):not(#paper-title):not(#paper-grid).homecal-embed-today,html[data-xlyneve-color-theme=\"paper-planner\"]:not(#paper-surface):not(#paper-ink):not(#paper-title):not(#paper-grid).homecal-embed-today body,html[data-xlyneve-color-theme=\"paper-planner\"]:not(#paper-surface):not(#paper-ink):not(#paper-title):not(#paper-grid).home-notepad-embedded,html[data-xlyneve-color-theme=\"paper-planner\"]:not(#paper-surface):not(#paper-ink):not(#paper-title):not(#paper-grid).home-notepad-embedded body{background:transparent!important;background-image:none!important;}\n","notebook-pop":"html:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"notebook-pop\"]{\n color-scheme:light;--theme-ink:#343943;--theme-muted-ink:#72716e;--refresh-cocoa:#343943;\n --refresh-rose:#8fcfc0;--refresh-lime:#fffaf1;--refresh-stone:#fffaf1;--refresh-blue:#f6f2e9;--refresh-terracotta:#527b73;\n --refresh-edge:#343943;--refresh-depth:4px 4px 0 #343943;--glass-light:#fffaf1;--glass-edge:#343943;--glass-shadow:#343943;\n --quick-panel:#fffaf1;--quick-field:#fffdf8;--quick-ink:#343943;--quick-soft:#f6f2e9;--quick-accent:#8fcfc0;--quick-accent-ink:#343943;--quick-edge:#343943;\n --clinical-panel:#fffaf1;--clinical-field:#fffdf8;--clinical-edge:#343943;--clinical-accent:#8fcfc0;--clinical-accent-ink:#343943;\n --homecal-header:#8fcfc0;--homecal-header-ink:#343943;--homecal-control:#fffaf1;--homecal-control-ink:#343943;--homecal-header-edge:#343943;--homecal-today:#f4d66f;--homecal-today-edge:#343943;\n --cal-ink:#343943;--cal-light:#f6f2e9;--cal-edge:#343943;--note-editor-depth:4px 4px 0 #343943;--note-editor-inset:none;--note-editor-radius:6px;\n --copy-feedback-accent:#527b73;--copy-feedback-soft:#f6f2e9;--cep-highlight-paper:#f4d66f;\n}\nhtml:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"notebook-pop\"],html:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"notebook-pop\"] body{background:linear-gradient(35deg,#f6f2e9 0 30%,#f6f2e9 30% 48%,#f6f2e9 48% 78%,#f6f2e9 78%) fixed!important;color:#343943!important;}\nhtml:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"notebook-pop\"] body::before{content:none!important;}\nhtml[data-xlyneve-color-theme=\"notebook-pop\"]:not(#paper-surface):not(#paper-ink):not(#paper-title):not(#paper-grid){--cep-card-surface:#fffaf1;--paper-grid-line:#3439430c;}\nhtml[data-xlyneve-color-theme=\"notebook-pop\"]:not(#paper-surface):not(#paper-ink):not(#paper-title):not(#paper-grid),html[data-xlyneve-color-theme=\"notebook-pop\"]:not(#paper-surface):not(#paper-ink):not(#paper-title):not(#paper-grid) body{background-color:#fffaf1!important;background-image:linear-gradient(var(--paper-grid-line) 1px,transparent 1px),linear-gradient(90deg,var(--paper-grid-line) 1px,transparent 1px)!important;background-size:14px 14px!important;background-attachment:fixed!important;color:#343943!important;}\nhtml[data-xlyneve-color-theme=\"notebook-pop\"]:not(#paper-surface):not(#paper-ink):not(#paper-title):not(#paper-grid).homecal-embed-today,html[data-xlyneve-color-theme=\"notebook-pop\"]:not(#paper-surface):not(#paper-ink):not(#paper-title):not(#paper-grid).homecal-embed-today body,html[data-xlyneve-color-theme=\"notebook-pop\"]:not(#paper-surface):not(#paper-ink):not(#paper-title):not(#paper-grid).home-notepad-embedded,html[data-xlyneve-color-theme=\"notebook-pop\"]:not(#paper-surface):not(#paper-ink):not(#paper-title):not(#paper-grid).home-notepad-embedded body{background:transparent!important;background-image:none!important;}\nhtml[data-xlyneve-color-theme=\"notebook-pop\"]:not(#notebook-pop-0):not(#notebook-pop-1):not(#notebook-pop-2):not(#notebook-pop-3):not(#notebook-pop-4):not(#notebook-pop-5):not(#notebook-pop-6):not(#notebook-pop-7):not(#notebook-pop-8):not(#notebook-pop-9):not(#notebook-pop-10):not(#notebook-pop-11):not(#notebook-pop-12):not(#notebook-pop-13){--cep-card-surface:#fffaf1;--paper-grid-line:#3439430b;--note-editor-radius:10px;}\nhtml[data-xlyneve-color-theme=\"notebook-pop\"]:not(#notebook-pop-0):not(#notebook-pop-1):not(#notebook-pop-2):not(#notebook-pop-3):not(#notebook-pop-4):not(#notebook-pop-5):not(#notebook-pop-6):not(#notebook-pop-7):not(#notebook-pop-8):not(#notebook-pop-9):not(#notebook-pop-10):not(#notebook-pop-11):not(#notebook-pop-12):not(#notebook-pop-13),html[data-xlyneve-color-theme=\"notebook-pop\"]:not(#notebook-pop-0):not(#notebook-pop-1):not(#notebook-pop-2):not(#notebook-pop-3):not(#notebook-pop-4):not(#notebook-pop-5):not(#notebook-pop-6):not(#notebook-pop-7):not(#notebook-pop-8):not(#notebook-pop-9):not(#notebook-pop-10):not(#notebook-pop-11):not(#notebook-pop-12):not(#notebook-pop-13) body{background-color:#f6f2e9!important;background-size:24px 24px!important;}\nhtml[data-xlyneve-color-theme=\"notebook-pop\"]:not(#notebook-pop-0):not(#notebook-pop-1):not(#notebook-pop-2):not(#notebook-pop-3):not(#notebook-pop-4):not(#notebook-pop-5):not(#notebook-pop-6):not(#notebook-pop-7):not(#notebook-pop-8):not(#notebook-pop-9):not(#notebook-pop-10):not(#notebook-pop-11):not(#notebook-pop-12):not(#notebook-pop-13).homecal-embed-today,html[data-xlyneve-color-theme=\"notebook-pop\"]:not(#notebook-pop-0):not(#notebook-pop-1):not(#notebook-pop-2):not(#notebook-pop-3):not(#notebook-pop-4):not(#notebook-pop-5):not(#notebook-pop-6):not(#notebook-pop-7):not(#notebook-pop-8):not(#notebook-pop-9):not(#notebook-pop-10):not(#notebook-pop-11):not(#notebook-pop-12):not(#notebook-pop-13).homecal-embed-today body,html[data-xlyneve-color-theme=\"notebook-pop\"]:not(#notebook-pop-0):not(#notebook-pop-1):not(#notebook-pop-2):not(#notebook-pop-3):not(#notebook-pop-4):not(#notebook-pop-5):not(#notebook-pop-6):not(#notebook-pop-7):not(#notebook-pop-8):not(#notebook-pop-9):not(#notebook-pop-10):not(#notebook-pop-11):not(#notebook-pop-12):not(#notebook-pop-13).home-notepad-embedded,html[data-xlyneve-color-theme=\"notebook-pop\"]:not(#notebook-pop-0):not(#notebook-pop-1):not(#notebook-pop-2):not(#notebook-pop-3):not(#notebook-pop-4):not(#notebook-pop-5):not(#notebook-pop-6):not(#notebook-pop-7):not(#notebook-pop-8):not(#notebook-pop-9):not(#notebook-pop-10):not(#notebook-pop-11):not(#notebook-pop-12):not(#notebook-pop-13).home-notepad-embedded body{background:transparent!important;background-image:none!important;}\n","pastel-desktop":"html:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"pastel-desktop\"]{\n color-scheme:light;--theme-ink:#40394c;--theme-muted-ink:#756d80;--refresh-cocoa:#40394c;\n --refresh-rose:#d7ccef;--refresh-lime:#fff7ee;--refresh-stone:#fff7ee;--refresh-blue:#f2d2c3;--refresh-terracotta:#a493c3;\n --refresh-edge:#40394c;--refresh-depth:4px 4px 0 #40394c;--glass-light:#fff7ee;--glass-edge:#40394c;--glass-shadow:#40394c;\n --quick-panel:#fff7ee;--quick-field:#fffaf5;--quick-ink:#40394c;--quick-soft:#e8e1f2;--quick-accent:#d7ccef;--quick-accent-ink:#40394c;--quick-edge:#40394c;\n --clinical-panel:#fff7ee;--clinical-field:#fffaf5;--clinical-edge:#40394c;--clinical-accent:#d7ccef;--clinical-accent-ink:#40394c;\n --homecal-header:#d7ccef;--homecal-header-ink:#40394c;--homecal-control:#fff7ee;--homecal-control-ink:#40394c;--homecal-header-edge:#40394c;--homecal-today:#d7ccef;--homecal-today-edge:#40394c;\n --cal-ink:#40394c;--cal-light:#f2d2c3;--cal-edge:#40394c;--note-editor-depth:4px 4px 0 #40394c;--note-editor-inset:none;--note-editor-radius:12px;\n --copy-feedback-accent:#a493c3;--copy-feedback-soft:#e8e1f2;--cep-highlight-paper:#f3dfaa;\n}\nhtml:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"pastel-desktop\"],html:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"pastel-desktop\"] body{background:linear-gradient(35deg,#f2d2c3 0 30%,#e7def2 30% 48%,#f2d2c3 48% 78%,#e7def2 78%) fixed!important;color:#40394c!important;}\nhtml:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"pastel-desktop\"] body::before{content:none!important;}\n","lavender-ink":"html:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"lavender-ink\"]{\n color-scheme:light;--theme-ink:#30322a;--theme-muted-ink:#6d685f;--refresh-cocoa:#30322a;\n --refresh-rose:#c2acd0;--refresh-lime:#f1ecdd;--refresh-stone:#f1ecdd;--refresh-blue:#d4cfd5;--refresh-terracotta:#8c729f;\n --refresh-edge:#30322a;--refresh-depth:4px 4px 0 #30322a;--glass-light:#f1ecdd;--glass-edge:#30322a;--glass-shadow:#30322a;\n --quick-panel:#f1ecdd;--quick-field:#f5efdf;--quick-ink:#30322a;--quick-soft:#e6dceb;--quick-accent:#c2acd0;--quick-accent-ink:#30322a;--quick-edge:#30322a;\n --clinical-panel:#f1ecdd;--clinical-field:#f5efdf;--clinical-edge:#30322a;--clinical-accent:#c2acd0;--clinical-accent-ink:#30322a;\n --homecal-header:#c2acd0;--homecal-header-ink:#30322a;--homecal-control:#f1ecdd;--homecal-control-ink:#30322a;--homecal-header-edge:#30322a;--homecal-today:#c2acd0;--homecal-today-edge:#30322a;\n --cal-ink:#30322a;--cal-light:#d4cfd5;--cal-edge:#30322a;--note-editor-depth:4px 4px 0 #30322a;--note-editor-inset:none;--note-editor-radius:12px;\n --copy-feedback-accent:#8c729f;--copy-feedback-soft:#e6dceb;--cep-highlight-paper:#dac7e4;\n}\nhtml:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"lavender-ink\"],html:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"lavender-ink\"] body{background:#d4cfd5!important;color:#30322a!important;}\nhtml:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"lavender-ink\"] body::before{content:none!important;}\n","soft-spectrum":"html:root:root:root:root:root:root[data-xlyneve-color-theme=\"soft-spectrum\"]{\n --theme-ink:#20242a;--theme-muted-ink:#626974;--refresh-cocoa:#20242a;--refresh-edge:#30363f;--refresh-depth:0 4px 16px #4057790d;\n --refresh-rose:#f1a9ea;--refresh-lime:#ffe077;--refresh-stone:#fff;--refresh-blue:#aee8f2;--refresh-terracotta:#bdcbf1;\n --quick-panel:#fff;--quick-field:#fff;--quick-ink:#20242a;--quick-soft:#e6f5f7;--quick-accent:#bdcbf1;--quick-accent-ink:#20242a;--quick-edge:#30363f;\n --clinical-panel:#fff;--clinical-field:#fff;--clinical-edge:#30363f;--clinical-accent:#bdcbf1;--clinical-accent-ink:#20242a;\n --homecal-header:linear-gradient(110deg,#e6f5f7,#c1ccee);--homecal-header-ink:#20242a;--homecal-control:#fff;--homecal-control-ink:#20242a;--homecal-header-edge:#30363f;--homecal-today:#ffe077;--homecal-today-edge:#30363f;\n --glass-light:#fff;--glass-edge:#30363f;--glass-shadow:#4057790d;--note-editor-depth:0 4px 16px #4057790d;--note-editor-inset:none;--note-editor-radius:18px;\n --copy-feedback-accent:#bdcbf1;--copy-feedback-soft:#e6f5f7;--cep-highlight-paper:#ffe077;\n color-scheme:light;\n}\nhtml:root:root:root:root:root:root[data-xlyneve-color-theme=\"soft-spectrum\"],html:root:root:root:root:root:root[data-xlyneve-color-theme=\"soft-spectrum\"] body{\n background:linear-gradient(120deg,#f5fbfc 0%,#e2f1f3 46%,#c2cbed 100%) fixed!important;color:#20242a!important;\n}\nhtml:root:root:root:root:root:root[data-xlyneve-color-theme=\"soft-spectrum\"] body::before{content:none!important;}\nhtml:root:root:root:root:root:root:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"soft-spectrum\"].theme-homecal body{\n --cal-ink:#20242a;--cal-light:#e6f3f7;--cal-edge:#ffffffb3;\n}\n","lilac-task":"html[data-xlyneve-color-theme=\"lilac-task\"]:not(#planner-scope):not(#planner-surfaces):not(#planner-controls):not(#planner-ink):not(#planner-shapes){\n color-scheme:light;--theme-ink:#222225;--theme-muted-ink:#64616b;\n --refresh-cocoa:#222225;--refresh-rose:#f7f5a4;--refresh-lime:#ffffff;--refresh-stone:#ffffff;--refresh-blue:#d8caf1;--refresh-terracotta:#d8caf1;--refresh-edge:#222225;\n --glass-light:#ffffff;--glass-edge:#222225;--glass-shadow:#49483f18;\n --quick-panel:#ffffff;--quick-field:#ffffff;--quick-ink:#222225;--quick-soft:#f7f5a4;--quick-accent:#d8caf1;--quick-accent-ink:#222225;--quick-edge:#222225;\n --clinical-panel:#ffffff;--clinical-field:#ffffff;--clinical-accent:#d8caf1;--clinical-accent-ink:#222225;--clinical-edge:#222225;\n --homecal-header:#d8caf1;--homecal-header-ink:#222225;--homecal-control:#ffffff;--homecal-control-ink:#222225;--homecal-header-edge:#222225;--homecal-today:#f7f5a4;--homecal-today-edge:#d8caf1;\n --cal-light:#ffffff;--cal-ink:#222225;--cal-edge:#222225;\n --note-editor-depth:0 3px 10px #49483f12;--note-editor-inset:none;--note-editor-radius:8px;\n --cep-highlight-paper:#f7f5a4;--copy-feedback-accent:#d8caf1;--copy-feedback-soft:#ffffff;--cep-scrollbar-colour:#aaa995;\n}\nhtml[data-xlyneve-color-theme=\"lilac-task\"]:not(#planner-scope):not(#planner-surfaces):not(#planner-controls):not(#planner-ink):not(#planner-shapes),html[data-xlyneve-color-theme=\"lilac-task\"]:not(#planner-scope):not(#planner-surfaces):not(#planner-controls):not(#planner-ink):not(#planner-shapes) body{background:#ffffff !important;color:#222225 !important;}\nhtml[data-xlyneve-color-theme=\"lilac-task\"]:not(#planner-scope):not(#planner-surfaces):not(#planner-controls):not(#planner-ink):not(#planner-shapes) body::before{content:none !important;}\nhtml[data-xlyneve-color-theme=\"lilac-task\"]:not(#planner-scope):not(#planner-surfaces):not(#planner-controls):not(#planner-ink):not(#planner-shapes),html[data-xlyneve-color-theme=\"lilac-task\"]:not(#planner-scope):not(#planner-surfaces):not(#planner-controls):not(#planner-ink):not(#planner-shapes) body{background:#f6f5f9 !important;}\nhtml[data-xlyneve-color-theme=\"lilac-task\"]:not(#planner-scope):not(#planner-surfaces):not(#planner-controls):not(#planner-ink):not(#planner-shapes){--quick-accent:#c6e7e9;--quick-soft:#d8caf1;--clinical-accent:#c6e7e9;--homecal-header:#c6e7e9;--homecal-today:#f7f5a4;--copy-feedback-accent:#c6e7e9;--cep-scrollbar-colour:#a7a0d9;}\nhtml[data-xlyneve-color-theme=\"lilac-task\"]:not(#cep-icon-depth-0):not(#cep-icon-depth-1):not(#cep-icon-depth-2):not(#cep-icon-depth-3):not(#cep-icon-depth-4):not(#cep-icon-depth-5):not(#cep-icon-depth-6):not(#cep-icon-depth-7):not(#cep-icon-depth-8):not(#cep-icon-depth-9):not(#cep-icon-depth-10):not(#cep-icon-depth-11):not(#cep-icon-depth-12){--cep-icon-offset-shadow:#000000;}\nhtml[data-xlyneve-color-theme=\"lilac-task\"]:not(#lilac-soft-0):not(#lilac-soft-1):not(#lilac-soft-2):not(#lilac-soft-3):not(#lilac-soft-4):not(#lilac-soft-5):not(#lilac-soft-6):not(#lilac-soft-7):not(#lilac-soft-8):not(#lilac-soft-9):not(#lilac-soft-10):not(#lilac-soft-11):not(#lilac-soft-12):not(#lilac-soft-13){\n --quick-edge:#77737f;--clinical-edge:#77737f;--refresh-edge:#77737f;\n --homecal-header-edge:#77737f;--cal-edge:#77737f;\n --quick-soft:#e5ddf5;--homecal-header:#e5ddf5;--note-editor-radius:18px;\n --note-editor-depth:0 3px 9px #24212e18;\n}\n","lavender-mint":"html[data-xlyneve-color-theme=\"lavender-mint\"]:not(#planner-scope):not(#planner-surfaces):not(#planner-controls):not(#planner-ink):not(#planner-shapes){\n color-scheme:light;--theme-ink:#181818;--theme-muted-ink:#64616b;\n --refresh-cocoa:#181818;--refresh-rose:#ffdd91;--refresh-lime:#fff8ea;--refresh-stone:#fffdf9;--refresh-blue:#c5bef5;--refresh-terracotta:#c5bef5;--refresh-edge:#181818;\n --glass-light:#fffdf9;--glass-edge:#181818;--glass-shadow:#49483f18;\n --quick-panel:#fffdf9;--quick-field:#fffdf9;--quick-ink:#181818;--quick-soft:#ffdd91;--quick-accent:#c5bef5;--quick-accent-ink:#181818;--quick-edge:#181818;\n --clinical-panel:#fffdf9;--clinical-field:#fffdf9;--clinical-accent:#c5bef5;--clinical-accent-ink:#181818;--clinical-edge:#181818;\n --homecal-header:#c5bef5;--homecal-header-ink:#181818;--homecal-control:#fffdf9;--homecal-control-ink:#181818;--homecal-header-edge:#181818;--homecal-today:#ffdd91;--homecal-today-edge:#c5bef5;\n --cal-light:#fffdf9;--cal-ink:#181818;--cal-edge:#181818;\n --note-editor-depth:0 3px 10px #49483f12;--note-editor-inset:none;--note-editor-radius:8px;\n --cep-highlight-paper:#ffdd91;--copy-feedback-accent:#c5bef5;--copy-feedback-soft:#fff8ea;--cep-scrollbar-colour:#aaa995;\n}\nhtml[data-xlyneve-color-theme=\"lavender-mint\"]:not(#planner-scope):not(#planner-surfaces):not(#planner-controls):not(#planner-ink):not(#planner-shapes),html[data-xlyneve-color-theme=\"lavender-mint\"]:not(#planner-scope):not(#planner-surfaces):not(#planner-controls):not(#planner-ink):not(#planner-shapes) body{background:#fffdf9 !important;color:#181818 !important;}\nhtml[data-xlyneve-color-theme=\"lavender-mint\"]:not(#planner-scope):not(#planner-surfaces):not(#planner-controls):not(#planner-ink):not(#planner-shapes) body::before{content:none !important;}\nhtml[data-xlyneve-color-theme=\"lavender-mint\"]:not(#planner-scope):not(#planner-surfaces):not(#planner-controls):not(#planner-ink):not(#planner-shapes),html[data-xlyneve-color-theme=\"lavender-mint\"]:not(#planner-scope):not(#planner-surfaces):not(#planner-controls):not(#planner-ink):not(#planner-shapes) body{background:#eeeef3 !important;}\nhtml[data-xlyneve-color-theme=\"lavender-mint\"]:not(#planner-scope):not(#planner-surfaces):not(#planner-controls):not(#planner-ink):not(#planner-shapes){--quick-accent:#7eb796;--quick-soft:#c5bef5;--clinical-accent:#7eb796;--homecal-header:#7eb796;--homecal-today:#ffdd91;--copy-feedback-accent:#7eb796;--cep-scrollbar-colour:#a7a0d9;}\nhtml[data-xlyneve-color-theme=\"lavender-mint\"]:not(#cep-icon-depth-0):not(#cep-icon-depth-1):not(#cep-icon-depth-2):not(#cep-icon-depth-3):not(#cep-icon-depth-4):not(#cep-icon-depth-5):not(#cep-icon-depth-6):not(#cep-icon-depth-7):not(#cep-icon-depth-8):not(#cep-icon-depth-9):not(#cep-icon-depth-10):not(#cep-icon-depth-11):not(#cep-icon-depth-12){--cep-icon-offset-shadow:#000000;}\n","outline-pop":"html[data-xlyneve-color-theme=\"outline-pop\"]:not(#planner-scope):not(#planner-surfaces):not(#planner-controls):not(#planner-ink):not(#planner-shapes){\n color-scheme:light;--theme-ink:#151515;--theme-muted-ink:#606060;\n --refresh-cocoa:#151515;--refresh-rose:#ffe065;--refresh-lime:#f4f4f4;--refresh-stone:#ffffff;--refresh-blue:#48beda;--refresh-terracotta:#48beda;--refresh-edge:#151515;\n --glass-light:#ffffff;--glass-edge:#151515;--glass-shadow:#49483f18;\n --quick-panel:#ffffff;--quick-field:#ffffff;--quick-ink:#151515;--quick-soft:#ffe065;--quick-accent:#48beda;--quick-accent-ink:#151515;--quick-edge:#151515;\n --clinical-panel:#ffffff;--clinical-field:#ffffff;--clinical-accent:#48beda;--clinical-accent-ink:#151515;--clinical-edge:#151515;\n --homecal-header:#48beda;--homecal-header-ink:#151515;--homecal-control:#ffffff;--homecal-control-ink:#151515;--homecal-header-edge:#151515;--homecal-today:#ffe065;--homecal-today-edge:#48beda;\n --cal-light:#ffffff;--cal-ink:#151515;--cal-edge:#151515;\n --note-editor-depth:0 3px 10px #49483f12;--note-editor-inset:none;--note-editor-radius:8px;\n --cep-highlight-paper:#ffe065;--copy-feedback-accent:#48beda;--copy-feedback-soft:#f4f4f4;--cep-scrollbar-colour:#aaa995;\n}\nhtml[data-xlyneve-color-theme=\"outline-pop\"]:not(#planner-scope):not(#planner-surfaces):not(#planner-controls):not(#planner-ink):not(#planner-shapes),html[data-xlyneve-color-theme=\"outline-pop\"]:not(#planner-scope):not(#planner-surfaces):not(#planner-controls):not(#planner-ink):not(#planner-shapes) body{background:#ffffff !important;color:#151515 !important;}\nhtml[data-xlyneve-color-theme=\"outline-pop\"]:not(#planner-scope):not(#planner-surfaces):not(#planner-controls):not(#planner-ink):not(#planner-shapes) body::before{content:none !important;}\nhtml[data-xlyneve-color-theme=\"outline-pop\"]:not(#planner-scope):not(#planner-surfaces):not(#planner-controls):not(#planner-ink):not(#planner-shapes),html[data-xlyneve-color-theme=\"outline-pop\"]:not(#planner-scope):not(#planner-surfaces):not(#planner-controls):not(#planner-ink):not(#planner-shapes) body{background:#f7f7f7 !important;}\n","vintage-pastel":"html:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"vintage-pastel\"]{\r\n  color-scheme:light; --cep-card-surface:#fffdf8; --theme-ink:#3d3c53; --theme-muted-ink:#716b81;\r\n  --vintage-paper:#f8f5ef; --vintage-edge:#f8f5ef;\r\n  --vintage-grain:none;\r\n  --vintage-header:linear-gradient(110deg,#cbc1ed 0%,#f0c6ad 50%,#afe0db 100%);\r\n  --vintage-raised:inset 0 1px 2px #ffffff24,inset 0 -1px 2px #3d3c530a,0 2px 4px #3d3c5310,2px 5px 10px #3d3c5316;\r\n  --vintage-panel:inset 0 1px 2px #ffffff24,0 2px 6px #3d3c5314;\r\n  --vintage-bar-raised:inset 0 1px 2px #ffffff24,inset 0 -1px 2px #8c795314,0 3px 5px #3d3c530d,0 7px 13px #3d3c5314;\r\n  --vintage-bar-pressed:inset 0 2px 4px #8c795333,inset 0 -1px 0 #ffffff80,0 1px 2px #3d3c530d;\r\n  --vintage-well:inset 1px 2px 4px #3d3c5324;\r\n  --refresh-cocoa:#3d3c53; --refresh-rose:#f0c6ad; --refresh-lime:#f8f5ef;\r\n  --refresh-stone:#f0c6ad; --refresh-blue:#f0c6ad; --refresh-terracotta:#cbc1ed;\r\n  --refresh-edge:#f8f5ef; --refresh-depth:var(--vintage-raised);\r\n  --quick-panel:#f8f5ef; --quick-field:#faf8f2; --quick-ink:#3d3c53;\r\n  --quick-accent:#f0c6ad; --quick-accent-ink:#3d3c53; --quick-soft:#afe0db; --quick-edge:#93b2a9;\r\n  --clinical-panel:#f8f5ef; --clinical-field:#faf8f2; --clinical-accent:#f0c6ad;\r\n  --clinical-accent-ink:#3d3c53; --clinical-edge:#bccbc3;\r\n  --homecal-header:var(--vintage-header); --homecal-header-ink:#3d3c53; --homecal-control:#f8f5ef;\r\n  --homecal-control-ink:#3d3c53; --homecal-header-edge:#93b2a9;\r\n  --homecal-today:#cbc1ed; --homecal-today-edge:#a79bc7; --homecal-today-shadow:#3d3c5326;\r\n  --cal-light:#f8f5ef; --cal-ink:#3d3c53; --cal-edge:#ccd1cc;\r\n  --note-editor-depth:var(--vintage-panel); --note-editor-inset:var(--vintage-well); --note-editor-radius:22px;\r\n  --vitals-panel:#f8f5ef; --vitals-field:#faf8f2;\r\n  --copy-feedback-accent:#f0c6ad; --copy-feedback-soft:#efdfa2;\r\n  --cep-highlight-paper:#e5d4e8; --cep-highlight-shadow:inset 0 1px 0 #fff7;\r\n}\nhtml:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"vintage-pastel\"],\r\nhtml:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"vintage-pastel\"] body{\r\n  color:#3d3c53!important; background-color:#f8f5ef!important;\r\n  background-image:none!important;\r\n  background-attachment:fixed!important;\r\n}\nhtml:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"vintage-pastel\"] body::before{content:none!important;}\n","mist-sculpture":"html:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"mist-sculpture\"]{\r\n  color-scheme:light; --theme-ink:#303d43; --theme-muted-ink:#606f76;\r\n  --mist-paper:#d3d4d7; --mist-edge:#9fadb0;\r\n  --mist-grain:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='144' height='144'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' opacity='.035' filter='url(%23n)'/%3E%3C/svg%3E\");\r\n  --mist-raised:inset 2px 3px 5px #ffffffa6,inset -3px -4px 7px #66666626,7px 12px 22px #55555533,-4px -5px 12px #f5f5f55c;\r\n  --mist-panel:inset 1px 2px 4px #ffffff8c,5px 9px 20px #5555552b;\r\n  --mist-well:inset 3px 4px 7px #5555552e,inset -2px -2px 5px #f5f5f58c;\r\n  --refresh-cocoa:#303d43; --refresh-rose:#c4c1d3; --refresh-lime:#dedbe8;\r\n  --refresh-stone:#d3d4d7; --refresh-blue:#c4c1d3; --refresh-terracotta:#d3b7c1;\r\n  --refresh-edge:#9fadb0; --refresh-depth:var(--mist-raised);\r\n  --quick-panel:#dde8e3; --quick-field:#d8e0e2; --quick-ink:#303d43;\r\n  --quick-accent:#c4c1d3; --quick-accent-ink:#303d43; --quick-soft:#c4c1d3; --quick-edge:#aaa5bc;\r\n  --clinical-panel:#d3d4d7; --clinical-field:#d8e0e2; --clinical-accent:#c4c1d3;\r\n  --clinical-accent-ink:#303d43; --clinical-edge:#9fadb0;\r\n  --homecal-header:#dfc5ce; --homecal-header-ink:#303d43; --homecal-control:#dedbe8;\r\n  --homecal-control-ink:#303d43; --homecal-header-edge:#bda2af;\r\n  --homecal-today:#f1e8c2; --homecal-today-edge:#c6bd96; --homecal-today-shadow:#435c6933;\r\n  --cal-light:#d3d4d7; --cal-ink:#303d43; --cal-edge:#9fadb0;\r\n  --note-editor-depth:var(--mist-panel); --note-editor-inset:var(--mist-well); --note-editor-radius:22px;\r\n  --vitals-panel:#d3d4d7; --vitals-field:#d8e0e2;\r\n  --copy-feedback-accent:#c4c1d3; --copy-feedback-soft:#f1e8c2;\r\n  --cep-highlight-paper:#f1e8c2; --cep-highlight-shadow:inset 0 1px 0 #fff7;\r\n}\nhtml:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"mist-sculpture\"],\r\nhtml:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"mist-sculpture\"] body{\r\n  color:#303d43!important; background-color:#d3d4d7!important;\r\n  background-image:var(--mist-grain),linear-gradient(135deg,#dadbde,#ced0d3)!important;\r\n  background-attachment:fixed!important;\r\n}\nhtml:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"mist-sculpture\"] body::before{content:none!important;}\n","colour-pop":"html:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"colour-pop\"]{\r\n  color-scheme:light; --theme-ink:#3f518f; --theme-muted-ink:#568b84;\r\n  --pop-paper:#ffffff; --pop-edge:#c6d8dc;\r\n  --pop-grain:none;\r\n  --pop-raised:0 2px 3px #3f518f12,2px 5px 10px #3f518f1a;\r\n  --pop-panel:0 2px 6px #3f518f16;\r\n  --pop-well:inset 1px 2px 4px #3f518f24;\r\n  --refresh-cocoa:#3f518f; --refresh-rose:#74b9af; --refresh-lime:#f5fafb;\r\n  --refresh-stone:#74b9af; --refresh-blue:#74b9af; --refresh-terracotta:#e6c3f2;\r\n  --refresh-edge:#c6d8dc; --refresh-depth:var(--pop-raised);\r\n  --quick-panel:#ffffff; --quick-field:#fffdf9; --quick-ink:#3f518f;\r\n  --quick-accent:#74b9af; --quick-accent-ink:#3f518f; --quick-soft:#bedff4; --quick-edge:#9ac5ce;\r\n  --clinical-panel:#ffffff; --clinical-field:#fffdf9; --clinical-accent:#74b9af;\r\n  --clinical-accent-ink:#3f518f; --clinical-edge:#b7cdd0;\r\n  --homecal-header:#e6c3f2; --homecal-header-ink:#3f518f; --homecal-control:#f5fafb;\r\n  --homecal-control-ink:#3f518f; --homecal-header-edge:#9ac5ce;\r\n  --homecal-today:#e6c3f2; --homecal-today-edge:#d5b3c0; --homecal-today-shadow:#3f518f26;\r\n  --cal-light:#f5fafb; --cal-ink:#3f518f; --cal-edge:#c6d8dc;\r\n  --note-editor-depth:var(--pop-panel); --note-editor-inset:var(--pop-well); --note-editor-radius:22px;\r\n  --vitals-panel:#ffffff; --vitals-field:#fffdf9;\r\n  --copy-feedback-accent:#74b9af; --copy-feedback-soft:#f8f2df;\r\n  --cep-highlight-paper:#d9e4ee; --cep-highlight-shadow:inset 0 1px 0 #fff7;\r\n}\nhtml:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"colour-pop\"],\r\nhtml:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"colour-pop\"] body{\r\n  color:#3f518f!important; background-color:#ffffff!important;\r\n  background-image:none!important;\r\n  background-attachment:fixed!important;\r\n}\nhtml:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"colour-pop\"] body::before{content:none!important;}\n","oyster-mist":"html:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"oyster-mist\"]{\r\n  color-scheme:light; --theme-ink:#15180f; --theme-muted-ink:#626650;\r\n  --oyster-paper:#fffbf3; --oyster-edge:#c8c3af;\r\n  --oyster-grain:none;\r\n  --oyster-raised:0 2px 3px #42463112,2px 5px 10px #4246311a;\r\n  --oyster-panel:0 2px 6px #42463116;\r\n  --oyster-well:inset 1px 2px 4px #42463124;\r\n  --refresh-cocoa:#15180f; --refresh-rose:#818263; --refresh-lime:#fffbf3;\r\n  --refresh-stone:#818263; --refresh-blue:#818263; --refresh-terracotta:#ddbaae;\r\n  --refresh-edge:#c8c3af; --refresh-depth:var(--oyster-raised);\r\n  --quick-panel:#fffbf3; --quick-field:#fffdf8; --quick-ink:#15180f;\r\n  --quick-accent:#818263; --quick-accent-ink:#15180f; --quick-soft:#c2c395; --quick-edge:#a3a67c;\r\n  --clinical-panel:#fffbf3; --clinical-field:#fffdf8; --clinical-accent:#818263;\r\n  --clinical-accent-ink:#15180f; --clinical-edge:#b5b69a;\r\n  --homecal-header:#dcd4c1; --homecal-header-ink:#15180f; --homecal-control:#fffbf3;\r\n  --homecal-control-ink:#15180f; --homecal-header-edge:#a3a67c;\r\n  --homecal-today:#ddbaae; --homecal-today-edge:#c0a392; --homecal-today-shadow:#42463126;\r\n  --cal-light:#fffbf3; --cal-ink:#15180f; --cal-edge:#c8c3af;\r\n  --note-editor-depth:var(--oyster-panel); --note-editor-inset:var(--oyster-well); --note-editor-radius:22px;\r\n  --vitals-panel:#fffbf3; --vitals-field:#fffdf8;\r\n  --copy-feedback-accent:#818263; --copy-feedback-soft:#f6ead4;\r\n  --cep-highlight-paper:#efd7cf; --cep-highlight-shadow:inset 0 1px 0 #fff7;\r\n}\nhtml:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"oyster-mist\"],\r\nhtml:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"oyster-mist\"] body{\r\n  color:#15180f!important; background-color:#fffbf3!important;\r\n  background-image:none!important;\r\n  background-attachment:fixed!important;\r\n}\nhtml:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"oyster-mist\"] body::before{content:none!important;}\n","blush-marble":"html:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"blush-marble\"]{\r\n  color-scheme:light; --theme-ink:#403b40; --theme-muted-ink:#787076;\r\n  --marble-paper:#ebe5e5; --marble-edge:#c7bfc1;\r\n  --marble-grain:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='540' height='460' viewBox='0 0 540 460'%3E%3Cpath d='M-30 380C90 320 118 260 180 220S325 170 370 80 490 40 580-20' fill='none' stroke='%23908a8d' stroke-opacity='.10' stroke-width='2'/%3E%3Cpath d='M-30 384C90 320 120 263 181 221S326 173 372 82 492 43 580-17M178 222C240 256 230 310 295 338' fill='none' stroke='%23b69a65' stroke-opacity='.17' stroke-width='.8'/%3E%3C/svg%3E\");\r\n  --marble-raised:inset 1px 2px 3px #fffb, inset -1px -2px 3px #51474d26, 0 2px 3px #51474d1c, 3px 6px 12px #51474d30;\r\n  --marble-panel:inset 0 1px 2px #fffc, 0 3px 10px #51474d26;\r\n  --marble-well:inset 2px 3px 5px #51474d26, inset -1px -2px 3px #fff9;\r\n  --refresh-cocoa:#403b40; --refresh-rose:#e3c4c8; --refresh-lime:#c2c5c6;\r\n  --refresh-stone:#e8d6d3; --refresh-blue:#e3c4c8; --refresh-terracotta:#f2efea;\r\n  --refresh-edge:#c7bfc1; --refresh-depth:var(--marble-raised);\r\n  --quick-panel:#ebe5e5; --quick-field:#f6f2f2; --quick-ink:#403b40;\r\n  --quick-accent:#b69a65; --quick-accent-ink:#30291f; --quick-soft:#eddbde; --quick-edge:#baa1a8;\r\n  --clinical-panel:#ebe5e5; --clinical-field:#f6f2f2; --clinical-accent:#b69a65;\r\n  --clinical-accent-ink:#30291f; --clinical-edge:#b9a8a4;\r\n  --homecal-header:#e3c4c8; --homecal-header-ink:#403b40; --homecal-control:#c2c5c6;\r\n  --homecal-control-ink:#403b40; --homecal-header-edge:#baa1a8;\r\n  --homecal-today:#f2efea; --homecal-today-edge:#b69a65; --homecal-today-shadow:#6c514033;\r\n  --cal-light:#ebe5e5; --cal-ink:#403b40; --cal-edge:#c7bfc1;\r\n  --note-editor-depth:var(--marble-panel); --note-editor-inset:var(--marble-well); --note-editor-radius:22px;\r\n  --vitals-panel:#ebe5e5; --vitals-field:#f6f2f2;\r\n  --copy-feedback-accent:#e3c4c8; --copy-feedback-soft:#ead6db;\r\n  --cep-highlight-paper:#e4d2c4; --cep-highlight-shadow:inset 0 1px 0 #fff7;\r\n}\nhtml:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"blush-marble\"],\r\nhtml:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"blush-marble\"] body{\r\n  color:#403b40!important; background-color:#ebe5e5!important;\r\n  background-image:radial-gradient(ellipse at 5% 20%,#e3c4c82b,transparent 46%),radial-gradient(ellipse at 95% 80%,#c2c5c633,transparent 48%),linear-gradient(135deg,#eeeaea,#dcd8d8)!important;\r\n  background-attachment:fixed!important;\r\n}\nhtml:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"blush-marble\"] body::before{content:none!important;}\n","clay-relief":"html:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"clay-relief\"]{\r\n  color-scheme:light; --theme-ink:#3e3536; --theme-muted-ink:#746761;\r\n  --clay-paper:#e9e5df; --clay-edge:#c5b6aa;\r\n  --clay-grain:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='144' height='144'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' opacity='.035' filter='url(%23n)'/%3E%3C/svg%3E\");\r\n  --clay-raised:inset 0 1px 1px #fffb, inset 0 -1px 1px #574a401c, 0 2px 3px #574a401a, 2px 4px 8px #574a4024;\r\n  --clay-panel:inset 0 1px 1px #fffb, 0 2px 6px #574a4024;\r\n  --clay-well:inset 1px 2px 4px #574a4026, inset -1px -1px 3px #fff8;\r\n  --refresh-cocoa:#3e3536; --refresh-rose:#b7a6bd; --refresh-lime:#ece8e1;\r\n  --refresh-stone:#cbc5c0; --refresh-blue:#b7a6bd; --refresh-terracotta:#d8bfae;\r\n  --refresh-edge:#c5b6aa; --refresh-depth:var(--clay-raised);\r\n  --quick-panel:#e9e5df; --quick-field:#f1eeea; --quick-ink:#3e3536;\r\n  --quick-accent:#b7a6bd; --quick-accent-ink:#3e3536; --quick-soft:#d8c9dd; --quick-edge:#aa94b3;\r\n  --clinical-panel:#e9e5df; --clinical-field:#f1eeea; --clinical-accent:#b7a6bd;\r\n  --clinical-accent-ink:#3e3536; --clinical-edge:#b6a392;\r\n  --homecal-header:#b7a6bd; --homecal-header-ink:#3e3536; --homecal-control:#ece8e1;\r\n  --homecal-control-ink:#3e3536; --homecal-header-edge:#aa94b3;\r\n  --homecal-today:#d8bfae; --homecal-today-edge:#bfaa9b; --homecal-today-shadow:#6c514033;\r\n  --cal-light:#e9e5df; --cal-ink:#3e3536; --cal-edge:#c5b6aa;\r\n  --note-editor-depth:var(--clay-panel); --note-editor-inset:var(--clay-well); --note-editor-radius:22px;\r\n  --vitals-panel:#e9e5df; --vitals-field:#f1eeea;\r\n  --copy-feedback-accent:#b7a6bd; --copy-feedback-soft:#e6d8ea;\r\n  --cep-highlight-paper:#e4d2c4; --cep-highlight-shadow:inset 0 1px 0 #fff7;\r\n}\nhtml:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"clay-relief\"],\r\nhtml:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"clay-relief\"] body{\r\n  color:#3e3536!important; background-color:#e9e5df!important;\r\n  background-image:var(--clay-grain),radial-gradient(ellipse at 0% 48%,#b3a59b33,transparent 48%),radial-gradient(ellipse at 94% 90%,#d8bfae20,transparent 46%),linear-gradient(135deg,#f0ede8,#e5e0da)!important;\r\n  background-attachment:fixed!important;\r\n}\nhtml:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"clay-relief\"] body::before{content:none!important;}\n","original":"html:root:root:root:root:root:root:root:root:is([data-xlyneve-color-theme=\"original\"],[data-xlyneve-color-theme=\"autumn\"],[data-xlyneve-color-theme=\"lake-mist\"],[data-xlyneve-color-theme=\"quiet-stone\"],[data-xlyneve-color-theme=\"warm-ivory\"],[data-xlyneve-color-theme=\"cloud-glass\"],[data-xlyneve-color-theme=\"midnight-glass\"]){\r\n  --subtle-edge-light:rgba(255,255,255,.56);\r\n  --subtle-edge-shade:rgba(35,38,44,.14);\r\n  --subtle-raised:inset 0 1px 1px var(--subtle-edge-light),inset 0 -1px 2px var(--subtle-edge-shade),0 2px 3px rgba(35,38,44,.12),0 5px 12px rgba(35,38,44,.12);\r\n  --subtle-small:inset 0 1px 1px var(--subtle-edge-light),inset 0 -1px 1px var(--subtle-edge-shade),0 2px 4px rgba(35,38,44,.18);\r\n  --subtle-inset:inset 2px 3px 5px rgba(35,38,44,.24),inset -1px -2px 3px var(--subtle-edge-light);\r\n  --note-editor-depth:var(--subtle-raised);\r\n  --note-editor-inset:var(--subtle-inset);\r\n}\nhtml:root:root:root:root:root:root:root:root:root:is([data-xlyneve-color-theme=\"original\"],[data-xlyneve-color-theme=\"palm-springs\"],[data-xlyneve-color-theme=\"autumn\"],[data-xlyneve-color-theme=\"lake-mist\"],[data-xlyneve-color-theme=\"quiet-stone\"]){\r\n  --matte-raised:inset 0 1px 1px #fff8,inset 0 -1px 2px #51474d18,0 2px 3px #51474d16,2px 4px 8px #51474d20;\r\n  --matte-panel:inset 0 1px 1px #fff8,0 2px 6px #51474d20;\r\n  --matte-well:inset 2px 3px 5px #51474d26,inset -1px -2px 3px #fff9;\r\n  --note-editor-depth:var(--matte-panel);\r\n  --note-editor-inset:var(--matte-well);\r\n  --refresh-depth:var(--matte-raised);\r\n  --note-editor-radius:22px;\r\n}\n","moon-clay":"","cloud-glass":"html:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"cloud-glass\"]{\r\n      color-scheme:light;--theme-ink:#273047;--theme-muted-ink:#65718a;\r\n      --cloud-surface:linear-gradient(145deg,rgba(255,255,255,.68),rgba(245,248,255,.30));\r\n      --cloud-depth:inset 0 1px 0 rgba(255,255,255,.92),0 7px 20px rgba(91,108,155,.10);\r\n      --cloud-well:inset 0 1px 4px rgba(105,116,153,.12),0 1px 0 rgba(255,255,255,.70);\r\n      --glass-light:rgba(248,250,255,.60);--glass-edge:rgba(255,255,255,.83);--glass-shadow:rgba(91,108,155,.12);\r\n      --refresh-cocoa:#273047;--refresh-rose:#d9c6e7;--refresh-lime:#c4ded9;--refresh-stone:#e9edf9;--refresh-blue:#c8daf1;--refresh-terracotta:#efcfb7;\r\n      --quick-panel:#eef1fc;--quick-field:rgba(255,255,255,.76);--quick-ink:#273047;--quick-soft:#e6e2f6;\r\n      --quick-accent:#c9bcec;--quick-accent-ink:#343957;--quick-edge:rgba(255,255,255,.85);\r\n      --clinical-panel:#eef1fc;--clinical-field:#f6f8ff;--clinical-accent:#c9bcec;--clinical-accent-ink:#343957;--clinical-edge:#c5cce1;\r\n      --homecal-header:#e5eafa;--homecal-header-ink:#273047;--homecal-control:#f2f5fe;--homecal-control-ink:#273047;--homecal-header-edge:rgba(255,255,255,.85);\r\n      --homecal-today:#ddd5f5;--homecal-today-edge:#ada4d6;--homecal-today-shadow:rgba(108,108,164,.14);\r\n      --note-editor-depth:var(--cloud-depth);--note-editor-inset:var(--cloud-well);--note-editor-radius:20px;\r\n      --vitals-panel:#eef1fc;--vitals-field:#f6f8ff;\r\n    }\nhtml:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"cloud-glass\"],html:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"cloud-glass\"] body{background:#e5eafa!important;color:#273047!important;}\nhtml:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"cloud-glass\"] body{\r\n      background-image:radial-gradient(ellipse at 3% 4%,rgba(176,180,244,.48),transparent 47%),radial-gradient(ellipse at 95% 8%,rgba(249,220,215,.38),transparent 36%),radial-gradient(ellipse at 83% 75%,rgba(175,208,249,.52),transparent 54%),radial-gradient(ellipse at 6% 92%,rgba(221,202,242,.55),transparent 48%),linear-gradient(125deg,#edf2fd,#e4eafa 65%,#eeeafa)!important;\r\n      background-attachment:fixed;\r\n    }\nhtml:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"cloud-glass\"] body::before{background:none!important;opacity:0!important;}\nhtml:root:root:root:root:root:root:root:root:is([data-xlyneve-color-theme=\"original\"],[data-xlyneve-color-theme=\"autumn\"],[data-xlyneve-color-theme=\"lake-mist\"],[data-xlyneve-color-theme=\"quiet-stone\"],[data-xlyneve-color-theme=\"warm-ivory\"],[data-xlyneve-color-theme=\"cloud-glass\"],[data-xlyneve-color-theme=\"midnight-glass\"]){\r\n  --subtle-edge-light:rgba(255,255,255,.56);\r\n  --subtle-edge-shade:rgba(35,38,44,.14);\r\n  --subtle-raised:inset 0 1px 1px var(--subtle-edge-light),inset 0 -1px 2px var(--subtle-edge-shade),0 2px 3px rgba(35,38,44,.12),0 5px 12px rgba(35,38,44,.12);\r\n  --subtle-small:inset 0 1px 1px var(--subtle-edge-light),inset 0 -1px 1px var(--subtle-edge-shade),0 2px 4px rgba(35,38,44,.18);\r\n  --subtle-inset:inset 2px 3px 5px rgba(35,38,44,.24),inset -1px -2px 3px var(--subtle-edge-light);\r\n  --note-editor-depth:var(--subtle-raised);\r\n  --note-editor-inset:var(--subtle-inset);\r\n}\n","midnight-glass":"html:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"midnight-glass\"]{\r\n      color-scheme:dark; --theme-ink:#e9edf5; --theme-muted-ink:#b2bdcd;\r\n      --midnight-surface:linear-gradient(135deg,#2c3541,#20242d);\r\n      --midnight-rim:linear-gradient(125deg,rgba(86,205,229,.9),rgba(104,143,209,.35) 48%,rgba(156,112,224,.85));\r\n      --midnight-depth:inset 0 1px 0 rgba(224,245,255,.09),0 4px 14px rgba(0,0,0,.22),0 0 8px rgba(86,205,229,.06);\r\n      --midnight-well:inset 0 2px 5px rgba(0,0,0,.32);\r\n      --glass-light:#262d38; --glass-edge:#55768e; --glass-shadow:rgba(0,0,0,.3);\r\n      --refresh-cocoa:#e9edf5; --refresh-rose:#8062af; --refresh-lime:#66c5d5; --refresh-stone:#20242c; --refresh-blue:#56cde5; --refresh-terracotta:#9c70e0;\r\n      --quick-panel:#262d38; --quick-field:#202731; --quick-ink:#e9edf5; --quick-soft:#303c4d; --quick-accent:#56cde5; --quick-accent-ink:#16242b; --quick-edge:#567b95;\r\n      --clinical-panel:#262d38; --clinical-field:#202731; --clinical-accent:#66bddc; --clinical-accent-ink:#15242d; --clinical-edge:#526a85;\r\n      --homecal-header:#252c37; --homecal-header-ink:#e9edf5; --homecal-control:#2d3644; --homecal-control-ink:#e9edf5; --homecal-header-edge:#526a85;\r\n      --homecal-today:#3a5070; --homecal-today-edge:#70d4e7; --homecal-today-shadow:rgba(86,205,229,.2);\r\n      --note-editor-depth:var(--midnight-depth); --note-editor-inset:var(--midnight-well); --note-editor-radius:20px;\r\n    }\nhtml:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"midnight-glass\"],html:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"midnight-glass\"] body{background:#1d2127!important;color:#e9edf5!important;}\nhtml:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"midnight-glass\"] body{background-image:radial-gradient(ellipse at 10% 0%,rgba(63,123,147,.13),transparent 48%),radial-gradient(ellipse at 100% 80%,rgba(116,74,155,.09),transparent 48%)!important;background-attachment:fixed;}\nhtml:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"midnight-glass\"] body::before{background:none!important;opacity:0!important;}\nhtml:root:root:root:root:root:root:root:root:is([data-xlyneve-color-theme=\"original\"],[data-xlyneve-color-theme=\"autumn\"],[data-xlyneve-color-theme=\"lake-mist\"],[data-xlyneve-color-theme=\"quiet-stone\"],[data-xlyneve-color-theme=\"warm-ivory\"],[data-xlyneve-color-theme=\"cloud-glass\"],[data-xlyneve-color-theme=\"midnight-glass\"]){\r\n  --subtle-edge-light:rgba(255,255,255,.56);\r\n  --subtle-edge-shade:rgba(35,38,44,.14);\r\n  --subtle-raised:inset 0 1px 1px var(--subtle-edge-light),inset 0 -1px 2px var(--subtle-edge-shade),0 2px 3px rgba(35,38,44,.12),0 5px 12px rgba(35,38,44,.12);\r\n  --subtle-small:inset 0 1px 1px var(--subtle-edge-light),inset 0 -1px 1px var(--subtle-edge-shade),0 2px 4px rgba(35,38,44,.18);\r\n  --subtle-inset:inset 2px 3px 5px rgba(35,38,44,.24),inset -1px -2px 3px var(--subtle-edge-light);\r\n  --note-editor-depth:var(--subtle-raised);\r\n  --note-editor-inset:var(--subtle-inset);\r\n}\nhtml:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"midnight-glass\"]{\r\n  --subtle-edge-light:rgba(224,245,255,.16);\r\n  --subtle-edge-shade:rgba(0,0,0,.3);\r\n  --subtle-inset:inset 2px 3px 5px rgba(0,0,0,.4),inset -1px -1px 2px rgba(224,245,255,.12);\r\n}\n","warm-ivory":"html:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"warm-ivory\"]{\r\n      --ivory-base:#e6dfd4; --ivory-paper:#eee7dd; --ivory-field:#f4eee5; --ivory-edge:#b9ad9e;\r\n      --ivory-depth:inset 0 1px 0 rgba(255,252,245,.72),0 2px 5px rgba(75,62,46,.10);\r\n      --ivory-well:inset 0 1px 3px rgba(75,62,46,.14),0 1px 0 rgba(255,252,245,.55);\r\n      --theme-ink:#37352f; --theme-muted-ink:#766d62;\r\n      --glass-light:#eee7dd; --glass-edge:#c7bcad; --glass-shadow:rgba(75,62,46,.12);\r\n      --refresh-cocoa:#37352f; --refresh-rose:#d8b9b3; --refresh-lime:#c9ceba; --refresh-stone:#e6dfd4; --refresh-blue:#b8c3b7; --refresh-terracotta:#c2aa73;\r\n      --quick-panel:#eee7dd; --quick-field:#f4eee5; --quick-ink:#37352f; --quick-soft:#e6d7cd;\r\n      --quick-accent:#c4a09b; --quick-accent-ink:#37352f; --quick-edge:#b9ad9e;\r\n      --clinical-panel:#eee7dd; --clinical-field:#f4eee5; --clinical-accent:#c4a09b; --clinical-accent-ink:#37352f; --clinical-edge:#b9ad9e;\r\n      --homecal-header:#e6dfd4; --homecal-header-ink:#37352f; --homecal-control:#eee7dd; --homecal-control-ink:#37352f; --homecal-header-edge:#b9ad9e;\r\n      --homecal-today:#e2cf9f; --homecal-today-edge:#b49c64; --homecal-today-shadow:rgba(75,62,46,.12);\r\n      --note-editor-depth:var(--ivory-depth); --note-editor-inset:var(--ivory-well); --note-editor-radius:20px;\r\n      --vitals-panel:#eee7dd; --vitals-field:#f4eee5; color-scheme:light;\r\n    }\nhtml:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"warm-ivory\"], html:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"warm-ivory\"] body{background:#e6dfd4!important;color:#37352f!important;}\nhtml:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"warm-ivory\"] body{background-image:linear-gradient(140deg,#ece5db 0%,#e6dfd4 65%,#ded5c8 100%)!important;background-attachment:fixed;}\nhtml:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"warm-ivory\"] body::before{background:none!important;opacity:0!important;}\nhtml:root:root:root:root:root:root:root:root:is([data-xlyneve-color-theme=\"original\"],[data-xlyneve-color-theme=\"autumn\"],[data-xlyneve-color-theme=\"lake-mist\"],[data-xlyneve-color-theme=\"quiet-stone\"],[data-xlyneve-color-theme=\"warm-ivory\"],[data-xlyneve-color-theme=\"cloud-glass\"],[data-xlyneve-color-theme=\"midnight-glass\"]){\r\n  --subtle-edge-light:rgba(255,255,255,.56);\r\n  --subtle-edge-shade:rgba(35,38,44,.14);\r\n  --subtle-raised:inset 0 1px 1px var(--subtle-edge-light),inset 0 -1px 2px var(--subtle-edge-shade),0 2px 3px rgba(35,38,44,.12),0 5px 12px rgba(35,38,44,.12);\r\n  --subtle-small:inset 0 1px 1px var(--subtle-edge-light),inset 0 -1px 1px var(--subtle-edge-shade),0 2px 4px rgba(35,38,44,.18);\r\n  --subtle-inset:inset 2px 3px 5px rgba(35,38,44,.24),inset -1px -2px 3px var(--subtle-edge-light);\r\n  --note-editor-depth:var(--subtle-raised);\r\n  --note-editor-inset:var(--subtle-inset);\r\n}\n","opal-pearl":"html[data-xlyneve-color-theme=\"opal-pearl\"]{\r\n      --opal-panel:#f5f7f6; --opal-field:#fbfcfa;\r\n      --opal-surface:radial-gradient(ellipse at 18% 0%,rgba(255,255,255,.96),transparent 58%),linear-gradient(135deg,rgba(246,249,248,.98),rgba(225,238,243,.96) 35%,rgba(239,228,238,.96) 63%,rgba(249,246,234,.98));\r\n      --opal-depth:inset 0 2px 3px rgba(255,255,255,.95),inset 0 -2px 4px rgba(124,143,152,.12),0 7px 16px rgba(75,99,112,.2),0 1px 2px rgba(75,99,112,.1);\r\n      --opal-well:inset 3px 4px 7px rgba(89,111,127,.2),inset -2px -2px 4px rgba(255,255,255,.85);\r\n      --theme-ink:#35424d; --theme-muted-ink:#74828b;\r\n      --glass-light:#f5f7f6; --glass-edge:rgba(255,255,255,.9); --glass-shadow:rgba(75,99,112,.18);\r\n      --refresh-cocoa:#35424d; --refresh-rose:#f4e8ec; --refresh-lime:#f7f3e5; --refresh-stone:#f5f7f6; --refresh-blue:#e8f1f4; --refresh-terracotta:#c9b67e;\r\n      --quick-panel:#f5f7f6; --quick-field:#fbfcfa; --quick-ink:#35424d; --quick-soft:#e8f1f4; --quick-accent:#b7ceda; --quick-accent-ink:#35424d; --quick-edge:rgba(255,255,255,.9);\r\n      --clinical-panel:#f5f7f6; --clinical-field:#fbfcfa; --clinical-accent:#b7ceda; --clinical-accent-ink:#35424d; --clinical-edge:rgba(255,255,255,.9);\r\n      --homecal-header:#f5f7f6; --homecal-header-ink:#35424d; --homecal-control:#fbfcfa; --homecal-control-ink:#35424d; --homecal-header-edge:rgba(255,255,255,.9);\r\n      --homecal-today:linear-gradient(145deg,#f1e9ed,#e6e8f2); --homecal-today-edge:rgba(201,182,126,.6); --homecal-today-shadow:rgba(75,99,112,.14);\r\n      --cal-light:#f5f7f6; --cal-ink:#35424d; --cal-edge:rgba(255,255,255,.9);\r\n      --note-editor-depth:var(--opal-depth); --note-editor-inset:var(--opal-well); --note-editor-radius:26px;\r\n      --cep-highlight-paper:#e9edf2; --cep-highlight-shadow:none;\r\n      --copy-feedback-accent:#b7ceda; --copy-feedback-soft:#f5f7f6;\r\n    }\nhtml:root:root:root:root:root[data-xlyneve-color-theme=\"opal-pearl\"],html:root:root:root:root:root[data-xlyneve-color-theme=\"opal-pearl\"] body{\r\n      background-color:#e8edf0 !important;\r\n      background-image:linear-gradient(145deg,#f0f3f4,#f6f3ef 48%,#edf2f5) !important;\r\n      background-size:cover !important; background-position:center !important; background-repeat:no-repeat !important;\r\n      background-attachment:fixed !important; color:#35424d;\r\n    }\nhtml:root:root:root:root:root[data-xlyneve-color-theme=\"opal-pearl\"] body::before{ background:none !important; opacity:0 !important; }\n","pastel-rose-5d":"html[data-xlyneve-color-theme=\"pastel-rose-5d\"]{\r\n      --rose-depth:inset 2px 2px 3px rgba(255,255,251,.95),inset -3px -4px 5px rgba(137,91,104,.18),0 3px 2px rgba(137,91,104,.2),7px 10px 18px rgba(137,91,104,.23),-5px -5px 12px rgba(255,255,251,.88);\r\n      --rose-edge:rgba(255,255,255,.85);\r\n    }\nhtml:root:root:root:root:root:is([data-xlyneve-color-theme=\"pastel-rose-5d\"],[data-xlyneve-color-theme=\"pastel-rose-recessed\"]){\r\n      --rose-base:#f6f5f3; --rose-panel:#f0efed; --rose-field:#faf9f7;\r\n      --rose-well:inset 2px 3px 5px rgba(111,79,88,.22),inset 0 -1px 0 rgba(255,255,255,.75);\r\n      --theme-ink:#3c3037; --theme-muted-ink:#7d6971;\r\n      --glass-light:#f0efed; --glass-edge:var(--rose-edge); --glass-shadow:rgba(137,91,104,.16);\r\n      --refresh-cocoa:#3c3037; --refresh-rose:#f3cdd4; --refresh-lime:#f8e1be; --refresh-stone:#fbf4f2; --refresh-blue:#dfeaf1; --refresh-terracotta:#f8aa80;\r\n      --quick-panel:#f0efed; --quick-field:#faf9f7; --quick-ink:#3c3037; --quick-soft:#f3cdd4; --quick-accent:#ce8a9f; --quick-accent-ink:#3c3037; --quick-edge:var(--rose-edge);\r\n      --clinical-panel:#f0efed; --clinical-field:#faf9f7; --clinical-accent:#ce8a9f; --clinical-accent-ink:#3c3037; --clinical-edge:var(--rose-edge);\r\n      --homecal-header:#f0efed; --homecal-header-ink:#3c3037; --homecal-control:#faf9f7; --homecal-control-ink:#3c3037; --homecal-header-edge:var(--rose-edge);\r\n      --homecal-today:#f8e1be; --homecal-today-edge:#dfc69f; --homecal-today-shadow:rgba(137,91,104,.12);\r\n      --cal-light:#fbf4f2; --cal-ink:#3c3037; --cal-edge:var(--rose-edge);\r\n      --note-editor-depth:var(--rose-depth); --note-editor-inset:var(--rose-well); --note-editor-radius:24px;\r\n      --cep-highlight-paper:#f3dfe6; --cep-highlight-shadow:none;\r\n      --copy-feedback-accent:#ce8a9f; --copy-feedback-soft:#f0efed;\r\n    }\nhtml:root:root:root:root:root:is([data-xlyneve-color-theme=\"pastel-rose-5d\"],[data-xlyneve-color-theme=\"pastel-rose-recessed\"]),html:root:root:root:root:root:is([data-xlyneve-color-theme=\"pastel-rose-5d\"],[data-xlyneve-color-theme=\"pastel-rose-recessed\"]) body{\r\n      background:var(--rose-base) !important; background-image:none !important; color:#3c3037;\r\n    }\nhtml:root:root:root:root:root:is([data-xlyneve-color-theme=\"pastel-rose-5d\"],[data-xlyneve-color-theme=\"pastel-rose-recessed\"]) body::before{ background:none !important; opacity:0 !important; }\n","pastel-rose-recessed":"html[data-xlyneve-color-theme=\"pastel-rose-recessed\"]{\r\n      --rose-depth:inset 5px 6px 9px rgba(120,117,110,.36),inset -4px -4px 7px rgba(255,255,255,.92);\r\n      --rose-edge:rgba(157,151,143,.28);\r\n    }\nhtml:root:root:root:root:root:is([data-xlyneve-color-theme=\"pastel-rose-5d\"],[data-xlyneve-color-theme=\"pastel-rose-recessed\"]){\r\n      --rose-base:#f6f5f3; --rose-panel:#f0efed; --rose-field:#faf9f7;\r\n      --rose-well:inset 2px 3px 5px rgba(111,79,88,.22),inset 0 -1px 0 rgba(255,255,255,.75);\r\n      --theme-ink:#3c3037; --theme-muted-ink:#7d6971;\r\n      --glass-light:#f0efed; --glass-edge:var(--rose-edge); --glass-shadow:rgba(137,91,104,.16);\r\n      --refresh-cocoa:#3c3037; --refresh-rose:#f3cdd4; --refresh-lime:#f8e1be; --refresh-stone:#fbf4f2; --refresh-blue:#dfeaf1; --refresh-terracotta:#f8aa80;\r\n      --quick-panel:#f0efed; --quick-field:#faf9f7; --quick-ink:#3c3037; --quick-soft:#f3cdd4; --quick-accent:#ce8a9f; --quick-accent-ink:#3c3037; --quick-edge:var(--rose-edge);\r\n      --clinical-panel:#f0efed; --clinical-field:#faf9f7; --clinical-accent:#ce8a9f; --clinical-accent-ink:#3c3037; --clinical-edge:var(--rose-edge);\r\n      --homecal-header:#f0efed; --homecal-header-ink:#3c3037; --homecal-control:#faf9f7; --homecal-control-ink:#3c3037; --homecal-header-edge:var(--rose-edge);\r\n      --homecal-today:#f8e1be; --homecal-today-edge:#dfc69f; --homecal-today-shadow:rgba(137,91,104,.12);\r\n      --cal-light:#fbf4f2; --cal-ink:#3c3037; --cal-edge:var(--rose-edge);\r\n      --note-editor-depth:var(--rose-depth); --note-editor-inset:var(--rose-well); --note-editor-radius:24px;\r\n      --cep-highlight-paper:#f3dfe6; --cep-highlight-shadow:none;\r\n      --copy-feedback-accent:#ce8a9f; --copy-feedback-soft:#f0efed;\r\n    }\nhtml:root:root:root:root:root:is([data-xlyneve-color-theme=\"pastel-rose-5d\"],[data-xlyneve-color-theme=\"pastel-rose-recessed\"]),html:root:root:root:root:root:is([data-xlyneve-color-theme=\"pastel-rose-5d\"],[data-xlyneve-color-theme=\"pastel-rose-recessed\"]) body{\r\n      background:var(--rose-base) !important; background-image:none !important; color:#3c3037;\r\n    }\nhtml:root:root:root:root:root:is([data-xlyneve-color-theme=\"pastel-rose-5d\"],[data-xlyneve-color-theme=\"pastel-rose-recessed\"]) body::before{ background:none !important; opacity:0 !important; }\nhtml:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"pastel-rose-recessed\"]{\r\n      --rose-base:#e9e9e1; --rose-panel:#e9e9e1; --rose-field:#e9e9e1;\r\n      --rose-depth:inset 0 2px 2px rgba(86,88,78,.27),inset 2px 5px 7px rgba(111,114,102,.23),inset 0 -1px 0 rgba(255,255,255,.65);\r\n      --rose-well:inset 0 2px 2px rgba(86,88,78,.25),inset 1px 3px 5px rgba(111,114,102,.2),inset 0 -1px 0 rgba(255,255,255,.6);\r\n      --rose-edge:transparent;\r\n      --quick-panel:#e9e9e1; --quick-field:#e9e9e1;\r\n      --clinical-panel:#e9e9e1; --clinical-field:#e9e9e1;\r\n      --homecal-header:#e9e9e1; --homecal-control:#e9e9e1;\r\n      --note-editor-radius:30px;\r\n    }\n","lavender-glass":"html[data-xlyneve-color-theme=\"lavender-glass\"]{\r\n      --duo-base:#e1e3eb; --duo-panel:#eaecf3; --duo-field:#f3f5f9;\r\n      --duo-material:linear-gradient(125deg,rgba(255,255,255,.65) 0%,rgba(255,255,255,.08) 21%,rgba(255,255,255,.02) 46%,rgba(215,232,255,.18) 70%,rgba(255,255,255,.4) 100%),linear-gradient(155deg,rgba(240,242,249,.16),rgba(205,222,240,.13));\r\n      --duo-scene:radial-gradient(ellipse at 10% 8%,rgba(238,233,248,.65),transparent 48%),radial-gradient(ellipse at 90% 30%,rgba(202,225,245,.65),transparent 44%),radial-gradient(ellipse at 15% 90%,rgba(238,239,243,.75),transparent 44%),linear-gradient(125deg,#e3e3ec,#dce6f0 60%,#e6e2ed);\r\n    }\nhtml:root:root:root:is([data-xlyneve-color-theme=\"lavender-glass\"],[data-xlyneve-color-theme=\"grey-lavender\"]){\r\n      --theme-ink:#44335d; --theme-muted-ink:#716680;\r\n      --duo-depth:inset 0 2px 3px rgba(255,255,255,.96),inset 1px 0 2px rgba(255,255,255,.65),inset 0 -1px 2px rgba(110,96,153,.18),0 0 9px rgba(235,235,255,.42),0 9px 20px rgba(89,68,119,.16);\r\n      --duo-inset:inset 3px 3px 7px rgba(89,68,119,.15),inset -3px -3px 7px rgba(255,255,255,.8);\r\n      --glass-light:var(--duo-panel); --glass-edge:rgba(255,255,255,.85); --glass-shadow:rgba(89,68,119,.12);\r\n      --refresh-cocoa:#44335d; --refresh-rose:var(--duo-panel); --refresh-lime:var(--duo-panel); --refresh-stone:var(--duo-base); --refresh-blue:#dedcf2; --refresh-terracotta:#c5b5e3;\r\n      --quick-panel:var(--duo-panel); --quick-field:var(--duo-field); --quick-ink:#44335d; --quick-soft:#e4dcef; --quick-accent:#d3c6ea; --quick-accent-ink:#44335d; --quick-edge:rgba(255,255,255,.85);\r\n      --clinical-panel:var(--duo-panel); --clinical-field:var(--duo-field); --clinical-accent:#d3c6ea; --clinical-accent-ink:#44335d; --clinical-edge:rgba(255,255,255,.85);\r\n      --homecal-header:var(--duo-material); --homecal-header-ink:#44335d; --homecal-control:var(--duo-field); --homecal-control-ink:#44335d;\r\n      --homecal-header-edge:rgba(255,255,255,.85); --homecal-today:#e3d8f3; --homecal-today-edge:#baa4da; --homecal-today-shadow:rgba(89,68,119,.12);\r\n      --cal-light:var(--duo-base); --cal-ink:#44335d; --cal-edge:rgba(255,255,255,.85);\r\n      --note-editor-depth:var(--duo-depth); --note-editor-inset:var(--duo-inset); --note-editor-radius:24px;\r\n      --cep-highlight-paper:#e6def1; --cep-highlight-shadow:none; --copy-feedback-accent:#bba6d9; --copy-feedback-soft:var(--duo-field);\r\n    }\nhtml:root:root:root:is([data-xlyneve-color-theme=\"lavender-glass\"],[data-xlyneve-color-theme=\"grey-lavender\"]),\r\n    html:root:root:root:is([data-xlyneve-color-theme=\"lavender-glass\"],[data-xlyneve-color-theme=\"grey-lavender\"]) body{ background-color:var(--duo-base) !important; background-image:var(--duo-scene) !important; background-attachment:fixed !important; color:#44335d; }\nhtml:root:root:root:is([data-xlyneve-color-theme=\"lavender-glass\"],[data-xlyneve-color-theme=\"grey-lavender\"]) body::before{ background:none !important; opacity:0 !important; }\n","grey-lavender":"html[data-xlyneve-color-theme=\"grey-lavender\"]{\r\n      --duo-base:#ebebeb; --duo-panel:#f0eff5; --duo-field:#f7f6fa;\r\n      --duo-material:linear-gradient(125deg,rgba(255,255,255,.74) 0%,rgba(255,255,255,.1) 21%,rgba(255,255,255,.03) 46%,rgba(219,229,251,.18) 70%,rgba(255,255,255,.48) 100%),linear-gradient(155deg,rgba(245,244,252,.15),rgba(214,214,233,.13));\r\n      --duo-scene:radial-gradient(ellipse at 10% 8%,rgba(249,249,254,.9),transparent 48%),radial-gradient(ellipse at 90% 30%,rgba(218,213,237,.5),transparent 44%),radial-gradient(ellipse at 15% 90%,rgba(228,236,241,.65),transparent 44%),linear-gradient(125deg,#ebebeb,#e6e7ed 60%,#ece9ef);\r\n    }\nhtml:root:root:root:is([data-xlyneve-color-theme=\"lavender-glass\"],[data-xlyneve-color-theme=\"grey-lavender\"]){\r\n      --theme-ink:#44335d; --theme-muted-ink:#716680;\r\n      --duo-depth:inset 0 2px 3px rgba(255,255,255,.96),inset 1px 0 2px rgba(255,255,255,.65),inset 0 -1px 2px rgba(110,96,153,.18),0 0 9px rgba(235,235,255,.42),0 9px 20px rgba(89,68,119,.16);\r\n      --duo-inset:inset 3px 3px 7px rgba(89,68,119,.15),inset -3px -3px 7px rgba(255,255,255,.8);\r\n      --glass-light:var(--duo-panel); --glass-edge:rgba(255,255,255,.85); --glass-shadow:rgba(89,68,119,.12);\r\n      --refresh-cocoa:#44335d; --refresh-rose:var(--duo-panel); --refresh-lime:var(--duo-panel); --refresh-stone:var(--duo-base); --refresh-blue:#dedcf2; --refresh-terracotta:#c5b5e3;\r\n      --quick-panel:var(--duo-panel); --quick-field:var(--duo-field); --quick-ink:#44335d; --quick-soft:#e4dcef; --quick-accent:#d3c6ea; --quick-accent-ink:#44335d; --quick-edge:rgba(255,255,255,.85);\r\n      --clinical-panel:var(--duo-panel); --clinical-field:var(--duo-field); --clinical-accent:#d3c6ea; --clinical-accent-ink:#44335d; --clinical-edge:rgba(255,255,255,.85);\r\n      --homecal-header:var(--duo-material); --homecal-header-ink:#44335d; --homecal-control:var(--duo-field); --homecal-control-ink:#44335d;\r\n      --homecal-header-edge:rgba(255,255,255,.85); --homecal-today:#e3d8f3; --homecal-today-edge:#baa4da; --homecal-today-shadow:rgba(89,68,119,.12);\r\n      --cal-light:var(--duo-base); --cal-ink:#44335d; --cal-edge:rgba(255,255,255,.85);\r\n      --note-editor-depth:var(--duo-depth); --note-editor-inset:var(--duo-inset); --note-editor-radius:24px;\r\n      --cep-highlight-paper:#e6def1; --cep-highlight-shadow:none; --copy-feedback-accent:#bba6d9; --copy-feedback-soft:var(--duo-field);\r\n    }\nhtml:root:root:root:is([data-xlyneve-color-theme=\"lavender-glass\"],[data-xlyneve-color-theme=\"grey-lavender\"]),\r\n    html:root:root:root:is([data-xlyneve-color-theme=\"lavender-glass\"],[data-xlyneve-color-theme=\"grey-lavender\"]) body{ background-color:var(--duo-base) !important; background-image:var(--duo-scene) !important; background-attachment:fixed !important; color:#44335d; }\nhtml:root:root:root:is([data-xlyneve-color-theme=\"lavender-glass\"],[data-xlyneve-color-theme=\"grey-lavender\"]) body::before{ background:none !important; opacity:0 !important; }\n","pearl-silver":"html:root:root:root[data-xlyneve-color-theme=\"pearl-silver\"]{\r\n      --theme-ink:#373d44; --theme-muted-ink:#70757d;\r\n      --pearl-base:#ebebeb; --pearl-card:rgba(250,250,247,.92);\r\n      --pearl-reflection:linear-gradient(118deg,rgba(223,236,240,.7) 0%,rgba(249,234,227,.62) 24%,rgba(226,227,234,.75) 48%,rgba(247,247,245,.92) 68%,rgba(226,231,240,.6) 100%);\r\n      --pearl-card-depth:inset 4px 4px 8px rgba(85,90,103,.16),inset -4px -4px 8px rgba(255,255,255,.94),0 1px 2px rgba(85,90,103,.08);\r\n      --pearl-depth:0 7px 16px rgba(85,90,103,.14),inset 0 1px 1px rgba(255,255,255,.96),inset 0 -1px 1px rgba(132,139,149,.12);\r\n      --pearl-inset:inset 2px 3px 6px rgba(100,108,119,.15),inset -2px -2px 5px rgba(255,255,255,.9);\r\n      --glass-light:rgba(250,250,247,.92); --glass-edge:rgba(102,110,121,.25); --glass-shadow:rgba(85,90,103,.14);\r\n      --refresh-cocoa:#373d44; --refresh-rose:#eeeeed; --refresh-lime:#f6f6f1; --refresh-stone:#ebebeb; --refresh-blue:#e4eaf0; --refresh-terracotta:#d9dce6;\r\n      --quick-panel:#f2f2f0; --quick-field:#f6f6f3; --quick-ink:#373d44; --quick-soft:#e9edf0;\r\n      --quick-accent:#d8e2e9; --quick-accent-ink:#373d44; --quick-edge:rgba(102,110,121,.25);\r\n      --clinical-panel:#f6f6f3; --clinical-field:#fafaf7; --clinical-accent:#d8e2e9; --clinical-accent-ink:#373d44; --clinical-edge:rgba(102,110,121,.25);\r\n      --homecal-header:var(--pearl-reflection); --homecal-header-ink:#373d44; --homecal-control:#f3f4f3; --homecal-control-ink:#373d44;\r\n      --homecal-header-edge:rgba(102,110,121,.25); --homecal-today:#e5ecf0; --homecal-today-edge:#a4b9c7; --homecal-today-shadow:rgba(85,90,103,.14);\r\n      --cal-light:#ebebeb; --cal-ink:#373d44; --cal-edge:rgba(102,110,121,.25);\r\n      --note-editor-depth:var(--pearl-card-depth); --note-editor-inset:var(--pearl-inset); --note-editor-radius:22px;\r\n      --cep-highlight-paper:#e7e9ed; --cep-highlight-shadow:inset 0 1px 0 rgba(255,255,255,.5);\r\n      --copy-feedback-accent:#b9c9d4; --copy-feedback-soft:#f6f6f3;\r\n    }\nhtml:root:root:root[data-xlyneve-color-theme=\"pearl-silver\"],html:root:root:root[data-xlyneve-color-theme=\"pearl-silver\"] body{\r\n      background-color:#ebebeb !important;\r\n      background-image:radial-gradient(ellipse at 8% 12%,rgba(228,240,244,.7),transparent 42%),radial-gradient(ellipse at 92% 65%,rgba(230,229,241,.6),transparent 44%),radial-gradient(ellipse at 75% 8%,rgba(245,222,210,.25),transparent 38%),linear-gradient(125deg,transparent 25%,rgba(255,255,249,.5) 35%,transparent 44%,rgba(219,233,240,.25) 69%,transparent 76%) !important;\r\n      background-attachment:fixed !important; color:#373d44;\r\n    }\nhtml:root:root:root[data-xlyneve-color-theme=\"pearl-silver\"] body::before{ background:none !important; opacity:0 !important; }\n","frost-outline":"html:root:root:root[data-xlyneve-color-theme=\"frost-outline\"]{\r\n      --frost-surface:#d5e0e8; --frost-ink:#34434f;\r\n      --frost-raised:7px 7px 14px rgba(115,133,147,.38),-7px -7px 15px rgba(255,255,255,.82),inset 1px 1px 2px rgba(255,255,255,.48);\r\n      --frost-inset:inset 5px 5px 9px rgba(115,133,147,.36),inset -5px -5px 9px rgba(255,255,255,.75);\r\n      --theme-ink:#34434f; --theme-muted-ink:#627584;\r\n      --glass-light:#d5e0e8; --glass-edge:rgba(140,176,207,.45); --glass-shadow:rgba(115,133,147,.3);\r\n      --refresh-cocoa:#34434f; --refresh-rose:#d5e0e8; --refresh-lime:#d5e0e8;\r\n      --refresh-stone:#d5e0e8; --refresh-blue:#d5e0e8; --refresh-terracotta:#379ee9;\r\n      --quick-panel:#d5e0e8; --quick-ink:#34434f; --quick-field:#d5e0e8; --quick-soft:#d5e0e8;\r\n      --quick-accent:#75bde9; --quick-accent-ink:#17354a; --quick-edge:rgba(140,176,207,.45);\r\n      --clinical-panel:#d5e0e8; --clinical-field:#d5e0e8; --clinical-accent:#75bde9; --clinical-accent-ink:#17354a; --clinical-edge:rgba(140,176,207,.45);\r\n      --homecal-header:#d5e0e8; --homecal-header-ink:#34434f; --homecal-control:#d5e0e8; --homecal-control-ink:#34434f;\r\n      --homecal-header-edge:rgba(140,176,207,.45); --homecal-today:#d5e0e8; --homecal-today-edge:#bc86ce; --homecal-today-shadow:rgba(115,133,147,.3);\r\n      --cal-light:#d5e0e8; --cal-ink:#34434f; --cal-edge:rgba(140,176,207,.45);\r\n      --note-editor-depth:var(--frost-raised); --note-editor-inset:var(--frost-inset); --note-editor-radius:24px;\r\n      --cep-highlight-paper:#e1e9ee; --cep-highlight-shadow:none;\r\n      --copy-feedback-accent:#379ee9; --copy-feedback-soft:#e1e9ee;\r\n    }\nhtml:root:root:root[data-xlyneve-color-theme=\"frost-outline\"],html:root:root:root[data-xlyneve-color-theme=\"frost-outline\"] body{\r\n      background:#d5e0e8 !important; background-image:linear-gradient(125deg,rgba(249,218,229,.22),rgba(249,218,229,.05) 55%,rgba(249,218,229,.14)) !important; color:#34434f;\r\n    }\nhtml:root:root:root[data-xlyneve-color-theme=\"frost-outline\"] body::before{ background:none !important; opacity:0 !important; }\n","porcelain":"html:root[data-xlyneve-color-theme=\"porcelain\"]{\r\n      --cep-highlight-paper:#e5ddd7;\r\n      --cep-highlight-shadow:0 1px 2px rgba(80,84,96,.04),inset 0 1px 0 rgba(255,255,255,.4);\r\n      --cep-highlight-dark-paper:#4c5059;\r\n      --cep-highlight-dark-shadow:0 1px 2px rgba(32,36,45,.08),inset 0 1px 0 rgba(255,255,255,.08);\r\n      --theme-ink:#353833; --theme-muted-ink:#747870;\r\n      --refresh-cocoa:#353833; --refresh-rose:#e8c2c0; --refresh-lime:#e9e9e1;\r\n      --refresh-stone:#e9e9e1; --refresh-blue:#9fb5d1; --refresh-terracotta:#9fb5d1;\r\n      --refresh-edge:transparent; --refresh-depth:8px 10px 18px rgba(68,73,59,.24);\r\n      --porcelain-grain:none;\r\n      --porcelain-raised:inset 1px 1px 2px rgba(255,255,255,.25),8px 9px 14px rgba(153,157,146,.42),-8px -8px 14px rgba(255,255,255,.94);\r\n      --porcelain-pressed:inset 4px 4px 8px rgba(153,157,146,.4),inset -4px -4px 7px rgba(255,255,255,.8);\r\n      --porcelain-recessed:0 0 0 3px #e9e9e1,4px 5px 9px rgba(153,157,146,.25),inset 4px 4px 7px rgba(153,157,146,.44),inset -4px -4px 7px rgba(255,255,255,.9);\r\n      --quick-panel:linear-gradient(145deg,#e9e9e1,#e9e9e1); --quick-ink:#353833;\r\n      --quick-accent:#e9e9e1; --quick-accent-ink:#353833; --quick-soft:#e9e9e1; --quick-field:#e9e9e1; --quick-edge:transparent;\r\n      --clinical-panel:#e9e9e1; --clinical-field:#e9e9e1; --clinical-accent:#9fb5d1; --clinical-accent-ink:#353833; --clinical-edge:transparent;\r\n      --copy-feedback-accent:#9fb5d1; --copy-feedback-soft:#e9e9e1;\r\n      --homecal-header:linear-gradient(145deg,#e9e9e1,#e9e9e1); --homecal-header-ink:#353833;\r\n      --homecal-control:#e9e9e1; --homecal-control-ink:#353833; --homecal-header-edge:transparent;\r\n      --homecal-today:#eed5d2; --homecal-today-edge:transparent; --homecal-today-shadow:rgba(68,73,59,.24);\r\n    }\nhtml:root[data-xlyneve-color-theme=\"porcelain\"],html:root[data-xlyneve-color-theme=\"porcelain\"] body{\r\n      color:#353833; background-color:#e9e9e1 !important;\r\n      background-image:none !important;\r\n      background-attachment:fixed !important;\r\n    }\nhtml:root[data-xlyneve-color-theme=\"porcelain\"] body::before{ background:none !important;opacity:0 !important; }\nhtml[data-xlyneve-color-theme=\"porcelain\"]{ --note-editor-depth:var(--porcelain-recessed); --note-editor-inset:var(--porcelain-pressed); --note-editor-radius:30px; }\n","lemon-ink":"html[data-xlyneve-color-theme=\"lemon-ink\"]{\r\n      --cep-highlight-paper:#c5b0e3;\r\n      --cep-highlight-shadow:inset 0 0 0 1px rgba(129,84,196,.3),0 1px 3px rgba(73,61,103,.12),inset 0 1px 0 rgba(255,255,255,.5);\r\n      --cep-highlight-dark-paper:#514c60;\r\n      --cep-highlight-dark-shadow:0 1px 3px rgba(38,31,56,.1),inset 0 1px 0 rgba(255,255,255,.1);\r\n      --theme-ink:#28263c; --theme-muted-ink:#79778f;\r\n      --refresh-cocoa:#28263c; --refresh-rose:#e9ebf6; --refresh-lime:#e9ebf6;\r\n      --refresh-stone:#e9ebf6; --refresh-blue:#e9ebf6; --refresh-terracotta:#9d46c4;\r\n      --refresh-edge:transparent; --refresh-depth:8px 10px 18px rgba(68,73,59,.24);\r\n      --aurora-grain:none;\r\n      --aurora-raised:inset 1px 1px 2px rgba(255,255,255,.25),6px 6px 12px rgba(169,172,197,.32),-6px -6px 12px rgba(255,255,255,.82);\r\n      --aurora-pressed:inset 4px 4px 7px rgba(169,172,197,.32),inset -4px -4px 7px rgba(255,255,255,.8);\r\n      --quick-panel:linear-gradient(145deg,#e9ebf6,#e9ebf6); --quick-ink:#28263c;\r\n      --quick-accent:#e9ebf6; --quick-accent-ink:#28263c; --quick-soft:#e9ebf6; --quick-field:#e9ebf6; --quick-edge:transparent;\r\n      --clinical-panel:#e9ebf6; --clinical-field:#e9ebf6; --clinical-accent:#9d46c4; --clinical-accent-ink:#28263c; --clinical-edge:transparent;\r\n      --copy-feedback-accent:#9d46c4; --copy-feedback-soft:#e9ebf6;\r\n      --homecal-header:linear-gradient(145deg,#e9ebf6,#e9ebf6); --homecal-header-ink:#28263c;\r\n      --homecal-control:#e9ebf6; --homecal-control-ink:#28263c; --homecal-header-edge:transparent;\r\n      --homecal-today:linear-gradient(145deg,#e7e7f2,#d8d4e7); --homecal-today-edge:rgba(169,172,197,.35); --homecal-today-shadow:rgba(169,172,197,.24);\r\n    }\nhtml[data-xlyneve-color-theme=\"lemon-ink\"],html[data-xlyneve-color-theme=\"lemon-ink\"] body{\r\n      color:#28263c; background-color:#e9ebf6 !important;\r\n      background-image:none !important;\r\n      background-attachment:fixed !important;\r\n    }\nhtml[data-xlyneve-color-theme=\"lemon-ink\"] body::before{ background:none !important;opacity:0 !important; }\nhtml[data-xlyneve-color-theme=\"lemon-ink\"],html[data-xlyneve-color-theme=\"lemon-ink\"] body{\r\n      background-color:#d9ddef !important;\r\n      background-image:none !important;\r\n      background-size:cover !important;\r\n      background-position:center !important;\r\n      background-repeat:no-repeat !important;\r\n      background-attachment:fixed !important;\r\n    }\nhtml[data-xlyneve-color-theme=\"lemon-ink\"]{ --note-editor-depth:var(--aurora-raised); --note-editor-inset:var(--aurora-pressed); --note-editor-radius:26px; }\nhtml[data-xlyneve-color-theme=\"lemon-ink\"]:not(#lemon-ink-0):not(#lemon-ink-1):not(#lemon-ink-2):not(#lemon-ink-3):not(#lemon-ink-4):not(#lemon-ink-5):not(#lemon-ink-6):not(#lemon-ink-7):not(#lemon-ink-8):not(#lemon-ink-9):not(#lemon-ink-10):not(#lemon-ink-11):not(#lemon-ink-12):not(#lemon-ink-13):not(#lemon-ink-14):not(#lemon-ink-15){\n --theme-ink:#211591;--theme-muted-ink:#625987;--page-header-ink:#211591;\n --refresh-cocoa:#211591;--refresh-rose:#f9dce4;--refresh-lime:#ffffdd;--refresh-stone:#ffffdd;--refresh-blue:#211591;--refresh-terracotta:#ffea69;--refresh-edge:#211591;--refresh-depth:0 3px 8px #21159112;\n --glass-light:#ffffdd;--glass-edge:#211591;--glass-shadow:#21159112;\n --quick-panel:#ffffdd;--quick-field:#fffef3;--quick-ink:#211591;--quick-soft:#f9dce4;--quick-accent:#ffea69;--quick-accent-ink:#211591;--quick-edge:#211591;\n --clinical-panel:#ffffdd;--clinical-field:#fffef3;--clinical-edge:#211591;--clinical-accent:#ffea69;--clinical-accent-ink:#211591;\n --homecal-header:#ffea69;--homecal-header-ink:#211591;--homecal-control:#ffffdd;--homecal-control-ink:#211591;--homecal-header-edge:#211591;--homecal-today:#ffea69;--homecal-today-edge:#211591;--homecal-today-shadow:#21159116;\n --cal-ink:#211591;--cal-light:#ffffdd;--cal-edge:#211591;\n --note-editor-depth:0 3px 8px #21159112;--note-editor-inset:none;--note-editor-radius:22px;\n --copy-feedback-accent:#211591;--copy-feedback-soft:#ffea69;--cep-highlight-paper:#ffea69;--masthead-bar:#ffea69;--masthead-bar-ink:#211591;\n}\nhtml[data-xlyneve-color-theme=\"lemon-ink\"]:not(#lemon-ink-0):not(#lemon-ink-1):not(#lemon-ink-2):not(#lemon-ink-3):not(#lemon-ink-4):not(#lemon-ink-5):not(#lemon-ink-6):not(#lemon-ink-7):not(#lemon-ink-8):not(#lemon-ink-9):not(#lemon-ink-10):not(#lemon-ink-11):not(#lemon-ink-12):not(#lemon-ink-13):not(#lemon-ink-14):not(#lemon-ink-15),html[data-xlyneve-color-theme=\"lemon-ink\"]:not(#lemon-ink-0):not(#lemon-ink-1):not(#lemon-ink-2):not(#lemon-ink-3):not(#lemon-ink-4):not(#lemon-ink-5):not(#lemon-ink-6):not(#lemon-ink-7):not(#lemon-ink-8):not(#lemon-ink-9):not(#lemon-ink-10):not(#lemon-ink-11):not(#lemon-ink-12):not(#lemon-ink-13):not(#lemon-ink-14):not(#lemon-ink-15) body{background:#f9dce4!important;background-image:none!important;color:#211591!important;}\nhtml[data-xlyneve-color-theme=\"lemon-ink\"]:not(#lemon-ink-0):not(#lemon-ink-1):not(#lemon-ink-2):not(#lemon-ink-3):not(#lemon-ink-4):not(#lemon-ink-5):not(#lemon-ink-6):not(#lemon-ink-7):not(#lemon-ink-8):not(#lemon-ink-9):not(#lemon-ink-10):not(#lemon-ink-11):not(#lemon-ink-12):not(#lemon-ink-13):not(#lemon-ink-14):not(#lemon-ink-15) body::before{content:none!important;}\nhtml[data-xlyneve-color-theme=\"lemon-ink\"]:not(#lemon-ink-0):not(#lemon-ink-1):not(#lemon-ink-2):not(#lemon-ink-3):not(#lemon-ink-4):not(#lemon-ink-5):not(#lemon-ink-6):not(#lemon-ink-7):not(#lemon-ink-8):not(#lemon-ink-9):not(#lemon-ink-10):not(#lemon-ink-11):not(#lemon-ink-12):not(#lemon-ink-13):not(#lemon-ink-14):not(#lemon-ink-15).theme-homecal{--homecal-header:#f9dce4;}\n","pastel-folio":"html[data-xlyneve-color-theme=\"pastel-folio\"]:not(#pastel-folio-0):not(#pastel-folio-1):not(#pastel-folio-2):not(#pastel-folio-3):not(#pastel-folio-4):not(#pastel-folio-5):not(#pastel-folio-6):not(#pastel-folio-7):not(#pastel-folio-8):not(#pastel-folio-9):not(#pastel-folio-10):not(#pastel-folio-11):not(#pastel-folio-12):not(#pastel-folio-13):not(#pastel-folio-14):not(#pastel-folio-15){\n --theme-ink:#232229;--theme-muted-ink:#636269;--page-header-ink:#232229;\n --refresh-cocoa:#232229;--refresh-rose:#fce3f6;--refresh-lime:#fff2b8;--refresh-stone:#f8f6fd;--refresh-blue:#e1f4fc;--refresh-terracotta:#e8e2ff;--refresh-edge:#232229;--refresh-depth:0 2px 5px #2322290d;\n --glass-light:#fff;--glass-edge:#232229;--glass-shadow:#2322290d;\n --quick-panel:#fff;--quick-field:#fff;--quick-ink:#232229;--quick-soft:#fff2b8;--quick-accent:#fff2b8;--quick-accent-ink:#232229;--quick-edge:#232229;\n --clinical-panel:#fff;--clinical-field:#fff;--clinical-edge:#232229;--clinical-accent:#fff2b8;--clinical-accent-ink:#232229;\n --homecal-header:#e8e2ff;--homecal-header-ink:#232229;--homecal-control:#fff;--homecal-control-ink:#232229;--homecal-header-edge:#232229;--homecal-today:#fff2b8;--homecal-today-edge:#232229;--homecal-today-shadow:#23222912;\n --cal-ink:#232229;--cal-light:#fff;--cal-edge:#232229;\n --note-editor-depth:0 2px 5px #2322290d;--note-editor-inset:none;--note-editor-radius:14px;\n --copy-feedback-accent:#232229;--copy-feedback-soft:#fff2b8;--cep-highlight-paper:#fff2b8;--masthead-bar:#ffffff;--masthead-bar-ink:#232229;\n}\nhtml[data-xlyneve-color-theme=\"pastel-folio\"]:not(#pastel-folio-0):not(#pastel-folio-1):not(#pastel-folio-2):not(#pastel-folio-3):not(#pastel-folio-4):not(#pastel-folio-5):not(#pastel-folio-6):not(#pastel-folio-7):not(#pastel-folio-8):not(#pastel-folio-9):not(#pastel-folio-10):not(#pastel-folio-11):not(#pastel-folio-12):not(#pastel-folio-13):not(#pastel-folio-14):not(#pastel-folio-15),html[data-xlyneve-color-theme=\"pastel-folio\"]:not(#pastel-folio-0):not(#pastel-folio-1):not(#pastel-folio-2):not(#pastel-folio-3):not(#pastel-folio-4):not(#pastel-folio-5):not(#pastel-folio-6):not(#pastel-folio-7):not(#pastel-folio-8):not(#pastel-folio-9):not(#pastel-folio-10):not(#pastel-folio-11):not(#pastel-folio-12):not(#pastel-folio-13):not(#pastel-folio-14):not(#pastel-folio-15) body{background:#f8f6fd!important;background-image:none!important;color:#232229!important;}\nhtml[data-xlyneve-color-theme=\"pastel-folio\"]:not(#pastel-folio-0):not(#pastel-folio-1):not(#pastel-folio-2):not(#pastel-folio-3):not(#pastel-folio-4):not(#pastel-folio-5):not(#pastel-folio-6):not(#pastel-folio-7):not(#pastel-folio-8):not(#pastel-folio-9):not(#pastel-folio-10):not(#pastel-folio-11):not(#pastel-folio-12):not(#pastel-folio-13):not(#pastel-folio-14):not(#pastel-folio-15) body::before{content:none!important;}\n","studio-pop":"html[data-xlyneve-color-theme=\"studio-pop\"]:not(#studio-pop-0):not(#studio-pop-1):not(#studio-pop-2):not(#studio-pop-3):not(#studio-pop-4):not(#studio-pop-5):not(#studio-pop-6):not(#studio-pop-7):not(#studio-pop-8):not(#studio-pop-9):not(#studio-pop-10):not(#studio-pop-11):not(#studio-pop-12):not(#studio-pop-13):not(#studio-pop-14):not(#studio-pop-15){\n --theme-ink:#171717;--theme-muted-ink:#636269;--page-header-ink:#171717;\n --refresh-cocoa:#171717;--refresh-rose:#c8bddf;--refresh-lime:#f5ad00;--refresh-stone:#f6e9e0;--refresh-blue:#f5ad00;--refresh-terracotta:#ef9acc;--refresh-edge:#171717;--refresh-depth:0 2px 5px #1717170d;\n --glass-light:#fff;--glass-edge:#171717;--glass-shadow:#1717170d;\n --quick-panel:#fff;--quick-field:#fff;--quick-ink:#171717;--quick-soft:#f5ad00;--quick-accent:#f5ad00;--quick-accent-ink:#171717;--quick-edge:#171717;\n --clinical-panel:#fff;--clinical-field:#fff;--clinical-edge:#171717;--clinical-accent:#f5ad00;--clinical-accent-ink:#171717;\n --homecal-header:#ef9acc;--homecal-header-ink:#171717;--homecal-control:#fff;--homecal-control-ink:#171717;--homecal-header-edge:#171717;--homecal-today:#f5ad00;--homecal-today-edge:#171717;--homecal-today-shadow:#17171712;\n --cal-ink:#171717;--cal-light:#fff;--cal-edge:#171717;\n --note-editor-depth:0 2px 5px #1717170d;--note-editor-inset:none;--note-editor-radius:14px;\n --copy-feedback-accent:#171717;--copy-feedback-soft:#f5ad00;--cep-highlight-paper:#f5ad00;--masthead-bar:#ffffff;--masthead-bar-ink:#171717;\n}\nhtml[data-xlyneve-color-theme=\"studio-pop\"]:not(#studio-pop-0):not(#studio-pop-1):not(#studio-pop-2):not(#studio-pop-3):not(#studio-pop-4):not(#studio-pop-5):not(#studio-pop-6):not(#studio-pop-7):not(#studio-pop-8):not(#studio-pop-9):not(#studio-pop-10):not(#studio-pop-11):not(#studio-pop-12):not(#studio-pop-13):not(#studio-pop-14):not(#studio-pop-15),html[data-xlyneve-color-theme=\"studio-pop\"]:not(#studio-pop-0):not(#studio-pop-1):not(#studio-pop-2):not(#studio-pop-3):not(#studio-pop-4):not(#studio-pop-5):not(#studio-pop-6):not(#studio-pop-7):not(#studio-pop-8):not(#studio-pop-9):not(#studio-pop-10):not(#studio-pop-11):not(#studio-pop-12):not(#studio-pop-13):not(#studio-pop-14):not(#studio-pop-15) body{background:#f6e9e0!important;background-image:none!important;color:#171717!important;}\nhtml[data-xlyneve-color-theme=\"studio-pop\"]:not(#studio-pop-0):not(#studio-pop-1):not(#studio-pop-2):not(#studio-pop-3):not(#studio-pop-4):not(#studio-pop-5):not(#studio-pop-6):not(#studio-pop-7):not(#studio-pop-8):not(#studio-pop-9):not(#studio-pop-10):not(#studio-pop-11):not(#studio-pop-12):not(#studio-pop-13):not(#studio-pop-14):not(#studio-pop-15) body::before{content:none!important;}\n","pop-board":"html[data-xlyneve-color-theme=\"pop-board\"]:not(#pop-board-0):not(#pop-board-1):not(#pop-board-2):not(#pop-board-3):not(#pop-board-4):not(#pop-board-5):not(#pop-board-6):not(#pop-board-7):not(#pop-board-8):not(#pop-board-9):not(#pop-board-10):not(#pop-board-11):not(#pop-board-12):not(#pop-board-13):not(#pop-board-14):not(#pop-board-15):not(#pop-board-16){\n  --board-ink:#151515;--board-paper:#fff;--board-orange:#ff791c;--board-blue:#b4e2f7;--board-lilac:#d8ccf9;--board-pink:#fac8e4;--board-lime:#c0f261;\n  --board-edge:2px solid var(--board-ink);--board-shadow:4px 4px 0 var(--board-ink);\n  --theme-ink:#151515;--theme-muted-ink:#525252;--page-header-ink:#151515;\n  --refresh-cocoa:#151515;--refresh-rose:#fac8e4;--refresh-lime:#c0f261;--refresh-stone:#f8f8f7;--refresh-blue:#b4e2f7;--refresh-terracotta:#ff791c;--refresh-edge:#151515;--refresh-depth:var(--board-shadow);\n  --glass-light:#fff;--glass-edge:#151515;--glass-shadow:#151515;\n  --quick-panel:#fff;--quick-field:#fff;--quick-ink:#151515;--quick-soft:#b4e2f7;--quick-accent:#ff791c;--quick-accent-ink:#151515;--quick-edge:#151515;\n  --clinical-panel:#fff;--clinical-field:#fff;--clinical-edge:#151515;--clinical-accent:#ff791c;--clinical-accent-ink:#151515;\n  --homecal-header:#b4e2f7;--homecal-header-ink:#151515;--homecal-control:#fff;--homecal-control-ink:#151515;--homecal-header-edge:#151515;--homecal-today:#c0f261;--homecal-today-edge:#151515;--homecal-today-shadow:#151515;\n  --cal-ink:#151515;--cal-light:#fff;--cal-edge:#151515;--note-editor-depth:var(--board-shadow);--note-editor-inset:none;--note-editor-radius:12px;\n  --copy-feedback-accent:#151515;--copy-feedback-soft:#c0f261;--cep-highlight-paper:#ffcf72;--masthead-bar:#fff;--masthead-bar-ink:#151515;\n}\nhtml[data-xlyneve-color-theme=\"pop-board\"]:not(#pop-board-0):not(#pop-board-1):not(#pop-board-2):not(#pop-board-3):not(#pop-board-4):not(#pop-board-5):not(#pop-board-6):not(#pop-board-7):not(#pop-board-8):not(#pop-board-9):not(#pop-board-10):not(#pop-board-11):not(#pop-board-12):not(#pop-board-13):not(#pop-board-14):not(#pop-board-15):not(#pop-board-16),html[data-xlyneve-color-theme=\"pop-board\"]:not(#pop-board-0):not(#pop-board-1):not(#pop-board-2):not(#pop-board-3):not(#pop-board-4):not(#pop-board-5):not(#pop-board-6):not(#pop-board-7):not(#pop-board-8):not(#pop-board-9):not(#pop-board-10):not(#pop-board-11):not(#pop-board-12):not(#pop-board-13):not(#pop-board-14):not(#pop-board-15):not(#pop-board-16) body{\n  background-color:#f8f8f7!important;background-image:radial-gradient(#15151510 .6px,transparent .6px)!important;\n  background-size:8px 8px!important;color:#151515!important;\n}\nhtml[data-xlyneve-color-theme=\"pop-board\"]:not(#pop-board-0):not(#pop-board-1):not(#pop-board-2):not(#pop-board-3):not(#pop-board-4):not(#pop-board-5):not(#pop-board-6):not(#pop-board-7):not(#pop-board-8):not(#pop-board-9):not(#pop-board-10):not(#pop-board-11):not(#pop-board-12):not(#pop-board-13):not(#pop-board-14):not(#pop-board-15):not(#pop-board-16) body::before{content:none!important;}\n","soft-stone":"html[data-xlyneve-color-theme=\"soft-stone\"]{\r\n      --cep-highlight-paper:#e3dfd5;\r\n      --cep-highlight-shadow:0 1px 2px rgba(80,84,96,.04),inset 0 1px 0 rgba(255,255,255,.4);\r\n      --cep-highlight-dark-paper:#4c5059;\r\n      --cep-highlight-dark-shadow:0 1px 2px rgba(32,36,45,.08),inset 0 1px 0 rgba(255,255,255,.08);\r\n      --theme-ink:#303238; --theme-muted-ink:#72757c;\r\n      --stone-lavender-mist:#c1a3e8; --stone-mist-gray:#d3b3d3; --stone-soft-mauve:#d8bfd8;\r\n      --stone-pale-lilac:#ead9f3; --stone-dusty-pink:#e4c1c1; --stone-soft-rose:#f4d7da;\r\n      --stone-surface:#e1e2e6; --stone-card-rim:var(--stone-dusty-pink);\r\n      --stone-control-rim:var(--stone-soft-mauve); --stone-todo-rim:#a9adb4;\r\n      --stone-rim-width:2px;\r\n      --refresh-cocoa:#303238; --refresh-rose:var(--stone-surface); --refresh-lime:var(--stone-surface);\r\n      --refresh-stone:var(--stone-surface); --refresh-blue:var(--stone-surface); --refresh-terracotta:#dfb53e;\r\n      --refresh-edge:var(--stone-card-rim); --refresh-depth:8px 10px 18px rgba(68,73,59,.24);\r\n      --stone-grain:none;\r\n      --stone-raised:inset 1px 1px 2px rgba(255,255,255,.25),6px 6px 12px rgba(166,169,179,.42),-6px -6px 12px rgba(255,255,255,.82);\r\n      --stone-pressed:inset 4px 4px 7px rgba(166,169,179,.42),inset -4px -4px 7px rgba(255,255,255,.8);\r\n      --quick-panel:linear-gradient(145deg,#e1e2e6,#e1e2e6); --quick-ink:#303238;\r\n      --quick-accent:#e1e2e6; --quick-accent-ink:#303238; --quick-soft:#e1e2e6; --quick-field:#e1e2e6; --quick-edge:transparent;\r\n      --clinical-panel:var(--stone-surface); --clinical-field:var(--stone-surface); --clinical-accent:#dfb53e; --clinical-accent-ink:#303238; --clinical-edge:var(--stone-card-rim);\r\n      --copy-feedback-accent:#dfb53e; --copy-feedback-soft:var(--stone-surface);\r\n      --homecal-header:linear-gradient(145deg,#e1e2e6,#e1e2e6); --homecal-header-ink:#303238;\r\n      --homecal-control:#e1e2e6; --homecal-control-ink:#303238; --homecal-header-edge:transparent;\r\n      --homecal-today:linear-gradient(145deg,#fff9e5,#f2e4ac); --homecal-today-edge:transparent; --homecal-today-shadow:rgba(68,73,59,.24);\r\n    }\nhtml[data-xlyneve-color-theme=\"soft-stone\"],html[data-xlyneve-color-theme=\"soft-stone\"] body{\r\n      color:#303238; background-color:#e1e2e6 !important;\r\n      background-image:none !important;\r\n      background-attachment:fixed !important;\r\n    }\nhtml[data-xlyneve-color-theme=\"soft-stone\"] body::before{ background:none !important;opacity:0 !important; }\nhtml[data-xlyneve-color-theme=\"soft-stone\"]{ --note-editor-depth:var(--stone-raised); --note-editor-inset:var(--stone-pressed); --note-editor-radius:26px; }\n","mint-ceramic":"html[data-xlyneve-color-theme=\"mint-ceramic\"]{\r\n      --theme-ink:#353c38; --theme-muted-ink:#626b65;\r\n      --refresh-cocoa:#353c38; --refresh-rose:#f0e1e5; --refresh-lime:#f2efd9;\r\n      --refresh-stone:#e6e0ef; --refresh-blue:#dde8f1; --refresh-terracotta:#b8c9ad;\r\n      --refresh-edge:#f8faf8; --refresh-depth:8px 10px 18px rgba(77,87,99,.24);\r\n      --mint-grain:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='grain'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' opacity='.055' filter='url(%23grain)'/%3E%3C/svg%3E\");\r\n      --mint-raised:inset 2px 2px 3px rgba(255,255,251,.95),inset -3px -4px 5px rgba(93,105,116,.18),0 3px 2px rgba(82,94,104,.2),7px 10px 18px rgba(77,87,99,.23),-5px -5px 12px rgba(255,255,251,.88);\r\n      --mint-pressed:inset 3px 4px 7px rgba(83,98,108,.3),inset -3px -3px 6px rgba(255,255,251,.95);\r\n      --quick-panel:linear-gradient(145deg,#dfe8e1,#fafaf7); --quick-ink:#353c38;\r\n      --quick-accent:#dde8f1; --quick-accent-ink:#353c38; --quick-soft:#dfe8e1; --quick-field:#f5f7f4; --quick-edge:#f8faf8;\r\n      --clinical-panel:#fafaf7; --clinical-field:#f5f7f4; --clinical-accent:#b8c9ad; --clinical-accent-ink:#353c38; --clinical-edge:#f8faf8;\r\n      --copy-feedback-accent:#b8c9ad; --copy-feedback-soft:#dfe8e1;\r\n      --homecal-header:linear-gradient(145deg,#dde8f1,#fafaf7); --homecal-header-ink:#353c38;\r\n      --homecal-control:#dfe8e1; --homecal-control-ink:#353c38; --homecal-header-edge:#f8faf8;\r\n      --homecal-today:linear-gradient(145deg,#f2efd9,#e7e0bc); --homecal-today-edge:#f8faf8; --homecal-today-shadow:rgba(77,87,99,.24);\r\n    }\nhtml[data-xlyneve-color-theme=\"mint-ceramic\"],html[data-xlyneve-color-theme=\"mint-ceramic\"] body{\r\n      color:#353c38; background-color:#fafaf7 !important;\r\n      background-image:var(--mint-grain),linear-gradient(145deg,#edf3f0 0%,#eef2f6 48%,#ede8f3 100%) !important;\r\n      background-attachment:fixed !important;\r\n    }\nhtml[data-xlyneve-color-theme=\"mint-ceramic\"] body::before{ background:none !important;opacity:0 !important; }\nhtml[data-xlyneve-color-theme=\"mint-ceramic\"].theme-home-glass{\r\n      --mint-control-surface:#e6e0ef; --quick-accent:#e6e0ef; --refresh-blue:#e6e0ef;\r\n    }\nhtml[data-xlyneve-color-theme=\"mint-ceramic\"].theme-home-glass,\r\n    html[data-xlyneve-color-theme=\"mint-ceramic\"].theme-home-glass body{\r\n      background-image:var(--mint-grain),linear-gradient(145deg,#f5f3f8 0%,#f5f5ef 55%,#f0edf4 100%) !important;\r\n    }\nhtml[data-xlyneve-color-theme=\"mint-ceramic\"]{ --note-editor-depth:var(--mint-raised); --note-editor-inset:var(--mint-pressed); --note-editor-radius:22px; }\n","autumn":"html[data-xlyneve-color-theme=\"autumn\"]{\r\n      --refresh-cocoa: #30272e;\r\n      --refresh-rose: #cfb1c4;\r\n      --refresh-lime: #b29494;\r\n      --refresh-stone: #ebe7e5;\r\n      --refresh-blue: #b29494;\r\n      --refresh-terracotta: #d09b70;\r\n      --refresh-edge: rgba(255, 255, 255, 0.82);\r\n      --refresh-depth: 0 12px 30px rgba(189, 176, 199, 0.12);\r\n      --theme-ink: #30272e;\r\n      --quick-panel: linear-gradient(145deg, rgba(248,246,246,.96), rgba(178, 148, 148,.58));\r\n      --quick-ink: #30272e;\r\n      --quick-accent: #bdb0c7;\r\n      --quick-accent-ink: #30272e;\r\n      --quick-soft: rgba(207, 177, 196,.42);\r\n      --quick-field: rgba(255,255,255,.76);\r\n      --quick-edge: rgba(178, 148, 148,.62);\r\n      --copy-feedback-accent: #bdb0c7;\r\n      --copy-feedback-soft: rgba(207, 177, 196,.56);\r\n      --clinical-panel: rgba(178, 148, 148,.78);\r\n      --clinical-field: rgba(248,246,246,.8);\r\n      --clinical-accent: #bdb0c7;\r\n      --clinical-accent-ink: #30272e;\r\n      --clinical-edge: rgba(189, 176, 199,.38);\r\n      --homecal-header: linear-gradient(135deg, rgba(207, 177, 196,.88), rgba(178, 148, 148,.82));\r\n      --homecal-header-ink: #30272e;\r\n      --homecal-control: rgba(248,246,246,.78);\r\n      --homecal-control-ink: #30272e;\r\n      --homecal-header-edge: rgba(189, 176, 199,.34);\r\n      --homecal-today: linear-gradient(145deg,rgba(235, 231, 229,.96),rgba(207, 177, 196,.88));\r\n      --homecal-today-edge: rgba(178, 148, 148,.6);\r\n      --homecal-today-shadow: rgba(189, 176, 199,.15);\r\n    }\nhtml[data-xlyneve-color-theme=\"autumn\"],\r\n    html[data-xlyneve-color-theme=\"autumn\"] body{\r\n      color: #30272e;\r\n      background-color: #f6f3f2 !important;\r\n      background-image:\r\n        radial-gradient(circle at 16% 10%, rgba(255, 255, 255, 0.98), transparent 34%),\r\n        radial-gradient(circle at 82% 18%, rgba(207, 177, 196, 0.2), transparent 38%),\r\n        radial-gradient(circle at 24% 84%, rgba(178, 148, 148, 0.22), transparent 38%),\r\n        linear-gradient(180deg, #fbfaf9 0%, #f3efef 56%, #e8e2e7 100%) !important;\r\n      background-attachment: fixed !important;\r\n    }\nhtml[data-xlyneve-color-theme=\"autumn\"] body::before{\r\n      opacity: 0.07 !important;\r\n      filter: grayscale(.18) sepia(.08) hue-rotate(135deg) saturate(.76);\r\n    }\nhtml[data-xlyneve-color-theme=\"autumn\"]{ --classic-recessed-shade:rgba(54,53,54,.28); }\nhtml:is([data-xlyneve-color-theme=\"autumn\"],[data-xlyneve-color-theme=\"hoya\"],[data-xlyneve-color-theme=\"lake-mist\"],[data-xlyneve-color-theme=\"palm-springs\"],[data-xlyneve-color-theme=\"quiet-stone\"]){\r\n      --classic-recessed:inset 5px 5px 8px var(--classic-recessed-shade),inset -1px -1px 2px rgba(255,255,255,.16);\r\n    }\nhtml:root:root:root:root:root:root:root:root:is([data-xlyneve-color-theme=\"original\"],[data-xlyneve-color-theme=\"autumn\"],[data-xlyneve-color-theme=\"lake-mist\"],[data-xlyneve-color-theme=\"quiet-stone\"],[data-xlyneve-color-theme=\"warm-ivory\"],[data-xlyneve-color-theme=\"cloud-glass\"],[data-xlyneve-color-theme=\"midnight-glass\"]){\r\n  --subtle-edge-light:rgba(255,255,255,.56);\r\n  --subtle-edge-shade:rgba(35,38,44,.14);\r\n  --subtle-raised:inset 0 1px 1px var(--subtle-edge-light),inset 0 -1px 2px var(--subtle-edge-shade),0 2px 3px rgba(35,38,44,.12),0 5px 12px rgba(35,38,44,.12);\r\n  --subtle-small:inset 0 1px 1px var(--subtle-edge-light),inset 0 -1px 1px var(--subtle-edge-shade),0 2px 4px rgba(35,38,44,.18);\r\n  --subtle-inset:inset 2px 3px 5px rgba(35,38,44,.24),inset -1px -2px 3px var(--subtle-edge-light);\r\n  --note-editor-depth:var(--subtle-raised);\r\n  --note-editor-inset:var(--subtle-inset);\r\n}\nhtml:root:root:root:root:root:root:root:root:root:is([data-xlyneve-color-theme=\"original\"],[data-xlyneve-color-theme=\"palm-springs\"],[data-xlyneve-color-theme=\"autumn\"],[data-xlyneve-color-theme=\"lake-mist\"],[data-xlyneve-color-theme=\"quiet-stone\"]){\r\n  --matte-raised:inset 0 1px 1px #fff8,inset 0 -1px 2px #51474d18,0 2px 3px #51474d16,2px 4px 8px #51474d20;\r\n  --matte-panel:inset 0 1px 1px #fff8,0 2px 6px #51474d20;\r\n  --matte-well:inset 2px 3px 5px #51474d26,inset -1px -2px 3px #fff9;\r\n  --note-editor-depth:var(--matte-panel);\r\n  --note-editor-inset:var(--matte-well);\r\n  --refresh-depth:var(--matte-raised);\r\n  --note-editor-radius:22px;\r\n}\n","hoya":"html[data-xlyneve-color-theme=\"hoya\"]{ --classic-recessed-shade:rgba(51,75,80,.28); }\nhtml:is([data-xlyneve-color-theme=\"autumn\"],[data-xlyneve-color-theme=\"hoya\"],[data-xlyneve-color-theme=\"lake-mist\"],[data-xlyneve-color-theme=\"palm-springs\"],[data-xlyneve-color-theme=\"quiet-stone\"]){\r\n      --classic-recessed:inset 5px 5px 8px var(--classic-recessed-shade),inset -1px -1px 2px rgba(255,255,255,.16);\r\n    }\nhtml:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"hoya\"]{\r\n  color-scheme:light; --theme-ink:#403b3e; --theme-muted-ink:#786e70;\r\n  --hoya-paper:#f0ece8; --hoya-edge:#c8bfba;\r\n  --hoya-grain:linear-gradient(135deg,#ffffff12,transparent 65%);\r\n  --hoya-raised:inset 0 1px 1px #fff8, inset 0 -1px 2px #51474d18, 0 2px 3px #51474d16, 2px 4px 8px #51474d20;\r\n  --hoya-panel:inset 0 1px 1px #fff8, 0 2px 6px #51474d20;\r\n  --hoya-well:inset 2px 3px 5px #51474d26, inset -1px -2px 3px #fff9;\r\n  --refresh-cocoa:#403b3e; --refresh-rose:#dfc8cd; --refresh-lime:#f1ede7;\r\n  --refresh-stone:#cad6e1; --refresh-blue:#dfc8cd; --refresh-terracotta:#d1e5e5;\r\n  --refresh-edge:#c8bfba; --refresh-depth:var(--hoya-raised);\r\n  --quick-panel:#f0ece8; --quick-field:#f1eeea; --quick-ink:#403b3e;\r\n  --quick-accent:#dfc8cd; --quick-accent-ink:#403b3e; --quick-soft:#eddbde; --quick-edge:#bea1a4;\r\n  --clinical-panel:#f0ece8; --clinical-field:#f1eeea; --clinical-accent:#dfc8cd;\r\n  --clinical-accent-ink:#403b3e; --clinical-edge:#d0c3c0;\r\n  --homecal-header:#dfc8cd; --homecal-header-ink:#403b3e; --homecal-control:#f1ede7;\r\n  --homecal-control-ink:#403b3e; --homecal-header-edge:#bea1a4;\r\n  --homecal-today:#d1e5e5; --homecal-today-edge:#dfc8cd; --homecal-today-shadow:#6c514033;\r\n  --cal-light:#f0ece8; --cal-ink:#403b3e; --cal-edge:#c8bfba;\r\n  --note-editor-depth:var(--hoya-panel); --note-editor-inset:var(--hoya-well); --note-editor-radius:22px;\r\n  --vitals-panel:#f0ece8; --vitals-field:#f1eeea;\r\n  --copy-feedback-accent:#dfc8cd; --copy-feedback-soft:#ead6db;\r\n  --cep-highlight-paper:#e4d2c4; --cep-highlight-shadow:inset 0 1px 0 #fff7;\r\n}\nhtml:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"hoya\"],\r\nhtml:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"hoya\"] body{\r\n  color:#403b3e!important; background-color:#f0ece8!important;\r\n  background-image:radial-gradient(ellipse at 5% 20%,#dfc8cd2b,transparent 46%),radial-gradient(ellipse at 95% 80%,#f1ede733,transparent 48%),linear-gradient(135deg,#efedeb,#d9d6d3)!important;\r\n  background-attachment:fixed!important;\r\n}\nhtml:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"hoya\"] body::before{content:none!important;}\n","lake-mist":"html[data-xlyneve-color-theme=\"lake-mist\"]{\r\n      --refresh-cocoa:#443d35;\r\n      --refresh-rose:#dbcad0;\r\n      --refresh-lime:#a2ac9e;\r\n      --refresh-stone:#f3f2ed;\r\n      --refresh-blue:#bfc6c6;\r\n      --refresh-terracotta:#d6cfca;\r\n      --refresh-edge:rgba(255,255,255,.82);\r\n      --refresh-depth:0 12px 30px rgba(68,61,53,.12);\r\n      --theme-ink:#443d35;\r\n      --quick-panel:linear-gradient(145deg,rgba(243,242,237,.97),rgba(191,198,198,.88));\r\n      --quick-ink:#443d35;\r\n      --quick-accent:#443d35;\r\n      --quick-accent-ink:#fff;\r\n      --quick-soft:rgba(219,202,208,.48);\r\n      --quick-field:rgba(243,242,237,.82);\r\n      --quick-edge:rgba(162,172,158,.62);\r\n      --copy-feedback-accent:#443d35;\r\n      --copy-feedback-soft:rgba(219,202,208,.58);\r\n      --clinical-panel:rgba(191,198,198,.86);\r\n      --clinical-field:rgba(243,242,237,.84);\r\n      --clinical-accent:#443d35;\r\n      --clinical-accent-ink:#fff;\r\n      --clinical-edge:rgba(162,172,158,.58);\r\n      --homecal-header:linear-gradient(135deg,rgba(191,198,198,.9),rgba(162,172,158,.84));\r\n      --homecal-header-ink:#443d35;\r\n      --homecal-control:rgba(243,242,237,.82);\r\n      --homecal-control-ink:#443d35;\r\n      --homecal-header-edge:rgba(68,61,53,.32);\r\n      --homecal-today:linear-gradient(145deg,rgba(243,242,237,.97),rgba(219,202,208,.82));\r\n      --homecal-today-edge:rgba(162,172,158,.62);\r\n      --homecal-today-shadow:rgba(68,61,53,.15);\r\n    }\nhtml[data-xlyneve-color-theme=\"lake-mist\"],\r\n    html[data-xlyneve-color-theme=\"lake-mist\"] body{\r\n      color:#443d35;\r\n      background-color:#f3f2ed !important;\r\n      background-image:radial-gradient(circle at 14% 12%,rgba(243,242,237,.98),transparent 34%),radial-gradient(circle at 84% 18%,rgba(219,202,208,.34),transparent 38%),radial-gradient(circle at 20% 86%,rgba(162,172,158,.25),transparent 38%),linear-gradient(180deg,#f7f6f2 0%,#eeece8 56%,#e3e6e2 100%) !important;\r\n      background-attachment:fixed !important;\r\n    }\nhtml[data-xlyneve-color-theme=\"lake-mist\"] body::before{ opacity:.07 !important;filter:sepia(.08) hue-rotate(338deg) saturate(.72); }\nhtml[data-xlyneve-color-theme=\"lake-mist\"]{ --classic-recessed-shade:rgba(68,61,53,.28); }\nhtml:is([data-xlyneve-color-theme=\"autumn\"],[data-xlyneve-color-theme=\"hoya\"],[data-xlyneve-color-theme=\"lake-mist\"],[data-xlyneve-color-theme=\"palm-springs\"],[data-xlyneve-color-theme=\"quiet-stone\"]){\r\n      --classic-recessed:inset 5px 5px 8px var(--classic-recessed-shade),inset -1px -1px 2px rgba(255,255,255,.16);\r\n    }\nhtml:root:root:root:root:root:root:root:root:is([data-xlyneve-color-theme=\"original\"],[data-xlyneve-color-theme=\"autumn\"],[data-xlyneve-color-theme=\"lake-mist\"],[data-xlyneve-color-theme=\"quiet-stone\"],[data-xlyneve-color-theme=\"warm-ivory\"],[data-xlyneve-color-theme=\"cloud-glass\"],[data-xlyneve-color-theme=\"midnight-glass\"]){\r\n  --subtle-edge-light:rgba(255,255,255,.56);\r\n  --subtle-edge-shade:rgba(35,38,44,.14);\r\n  --subtle-raised:inset 0 1px 1px var(--subtle-edge-light),inset 0 -1px 2px var(--subtle-edge-shade),0 2px 3px rgba(35,38,44,.12),0 5px 12px rgba(35,38,44,.12);\r\n  --subtle-small:inset 0 1px 1px var(--subtle-edge-light),inset 0 -1px 1px var(--subtle-edge-shade),0 2px 4px rgba(35,38,44,.18);\r\n  --subtle-inset:inset 2px 3px 5px rgba(35,38,44,.24),inset -1px -2px 3px var(--subtle-edge-light);\r\n  --note-editor-depth:var(--subtle-raised);\r\n  --note-editor-inset:var(--subtle-inset);\r\n}\nhtml:root:root:root:root:root:root:root:root:root:is([data-xlyneve-color-theme=\"original\"],[data-xlyneve-color-theme=\"palm-springs\"],[data-xlyneve-color-theme=\"autumn\"],[data-xlyneve-color-theme=\"lake-mist\"],[data-xlyneve-color-theme=\"quiet-stone\"]){\r\n  --matte-raised:inset 0 1px 1px #fff8,inset 0 -1px 2px #51474d18,0 2px 3px #51474d16,2px 4px 8px #51474d20;\r\n  --matte-panel:inset 0 1px 1px #fff8,0 2px 6px #51474d20;\r\n  --matte-well:inset 2px 3px 5px #51474d26,inset -1px -2px 3px #fff9;\r\n  --note-editor-depth:var(--matte-panel);\r\n  --note-editor-inset:var(--matte-well);\r\n  --refresh-depth:var(--matte-raised);\r\n  --note-editor-radius:22px;\r\n}\n","palm-springs":"html[data-xlyneve-color-theme=\"palm-springs\"]{\r\n      --refresh-cocoa:#b1bfc1;--refresh-rose:#e5cdc8;--refresh-lime:#e1d1a6;--refresh-stone:#f5f3ef;--refresh-blue:#c7d5c7;--refresh-terracotta:#e1d1a6;\r\n      --refresh-edge:rgba(255,255,255,.84);--refresh-depth:0 12px 30px rgba(177,191,193,.14);--theme-ink:#263333;\r\n      --quick-panel:linear-gradient(145deg,rgba(245,243,239,.98),rgba(229,205,200,.62));--quick-ink:#263333;--quick-accent:#b1bfc1;--quick-accent-ink:#263333;--quick-soft:rgba(229,205,200,.38);--quick-field:rgba(245,243,239,.9);--quick-edge:rgba(225,209,166,.62);\r\n      --copy-feedback-accent:#e1d1a6;--copy-feedback-soft:rgba(229,205,200,.5);--clinical-panel:rgba(229,205,200,.78);--clinical-field:rgba(245,243,239,.9);--clinical-accent:#b1bfc1;--clinical-accent-ink:#263333;--clinical-edge:rgba(225,209,166,.62);\r\n      --homecal-header:linear-gradient(135deg,rgba(177,191,193,.94),rgba(229,205,200,.8));--homecal-header-ink:#263333;--homecal-control:rgba(245,243,239,.9);--homecal-control-ink:#263333;--homecal-header-edge:rgba(225,209,166,.58);--homecal-today:linear-gradient(145deg,rgba(245,243,239,.98),rgba(199,213,199,.9));--homecal-today-edge:rgba(229,205,200,.58);--homecal-today-shadow:rgba(177,191,193,.16);\r\n    }\nhtml[data-xlyneve-color-theme=\"palm-springs\"],html[data-xlyneve-color-theme=\"palm-springs\"] body{ color:#263333;background-color:#f2f3f3 !important;background-image:none !important; }\nhtml[data-xlyneve-color-theme=\"palm-springs\"] body::before{ opacity:.06 !important;filter:sepia(.08) hue-rotate(326deg) saturate(.82); }\nhtml[data-xlyneve-color-theme=\"palm-springs\"]{\r\n      --palm-soft-depth:0 1px 0 rgba(251,248,245,.65),0 3px 7px rgba(31,44,44,.1),inset 5px 5px 8px rgba(31,44,44,.22),inset -4px -4px 7px rgba(251,248,245,.65);\r\n    }\nhtml[data-xlyneve-color-theme=\"palm-springs\"]{ --note-editor-depth:var(--palm-soft-depth); --note-editor-inset:var(--palm-soft-depth); --note-editor-radius:22px; }\nhtml[data-xlyneve-color-theme=\"palm-springs\"]{ --classic-recessed-shade:rgba(31,44,44,.28); }\nhtml:is([data-xlyneve-color-theme=\"autumn\"],[data-xlyneve-color-theme=\"hoya\"],[data-xlyneve-color-theme=\"lake-mist\"],[data-xlyneve-color-theme=\"palm-springs\"],[data-xlyneve-color-theme=\"quiet-stone\"]){\r\n      --classic-recessed:inset 5px 5px 8px var(--classic-recessed-shade),inset -1px -1px 2px rgba(255,255,255,.16);\r\n    }\nhtml:root:root:root:root:root:root:root:root:root:is([data-xlyneve-color-theme=\"original\"],[data-xlyneve-color-theme=\"palm-springs\"],[data-xlyneve-color-theme=\"autumn\"],[data-xlyneve-color-theme=\"lake-mist\"],[data-xlyneve-color-theme=\"quiet-stone\"]){\r\n  --matte-raised:inset 0 1px 1px #fff8,inset 0 -1px 2px #51474d18,0 2px 3px #51474d16,2px 4px 8px #51474d20;\r\n  --matte-panel:inset 0 1px 1px #fff8,0 2px 6px #51474d20;\r\n  --matte-well:inset 2px 3px 5px #51474d26,inset -1px -2px 3px #fff9;\r\n  --note-editor-depth:var(--matte-panel);\r\n  --note-editor-inset:var(--matte-well);\r\n  --refresh-depth:var(--matte-raised);\r\n  --note-editor-radius:22px;\r\n}\n","quiet-stone":"html[data-xlyneve-color-theme=\"quiet-stone\"]{\r\n      --refresh-cocoa:#393831;--refresh-rose:#b8aea8;--refresh-lime:#dccfc1;--refresh-stone:#f0efe6;--refresh-blue:#c6c9d2;--refresh-terracotta:#b8aea8;--refresh-edge:rgba(255,255,255,.82);\r\n      --card-ink:#393831;--card-glass:rgba(234,234,234,.82);--page-header-glass:rgba(184,174,168,.78);--page-header-ink:#393831;\r\n      --quick-panel:linear-gradient(145deg,rgba(240,239,230,.98),rgba(198,201,210,.76));--quick-ink:#393831;--quick-accent:#393831;--quick-accent-ink:#fff;--quick-soft:rgba(220,207,193,.52);--quick-field:rgba(234,234,234,.86);--quick-edge:rgba(184,174,168,.66);\r\n    }\nhtml[data-xlyneve-color-theme=\"quiet-stone\"],html[data-xlyneve-color-theme=\"quiet-stone\"] body{ color:#393831;background-color:#f0efe6 !important;background-image:radial-gradient(circle at 12% 12%,rgba(234,234,234,.98),transparent 34%),radial-gradient(circle at 88% 22%,rgba(198,201,210,.34),transparent 40%),radial-gradient(circle at 16% 88%,rgba(220,207,193,.38),transparent 40%),linear-gradient(180deg,#f0efe6 0%,#eaeaea 100%) !important;background-attachment:fixed !important; }\nhtml[data-xlyneve-color-theme=\"quiet-stone\"] body::before{ opacity:.055 !important;filter:grayscale(.18) sepia(.05); }\nhtml[data-xlyneve-color-theme=\"quiet-stone\"]{ --classic-recessed-shade:rgba(57,56,49,.28); }\nhtml:is([data-xlyneve-color-theme=\"autumn\"],[data-xlyneve-color-theme=\"hoya\"],[data-xlyneve-color-theme=\"lake-mist\"],[data-xlyneve-color-theme=\"palm-springs\"],[data-xlyneve-color-theme=\"quiet-stone\"]){\r\n      --classic-recessed:inset 5px 5px 8px var(--classic-recessed-shade),inset -1px -1px 2px rgba(255,255,255,.16);\r\n    }\nhtml:root:root:root:root:root:root:root:root:is([data-xlyneve-color-theme=\"original\"],[data-xlyneve-color-theme=\"autumn\"],[data-xlyneve-color-theme=\"lake-mist\"],[data-xlyneve-color-theme=\"quiet-stone\"],[data-xlyneve-color-theme=\"warm-ivory\"],[data-xlyneve-color-theme=\"cloud-glass\"],[data-xlyneve-color-theme=\"midnight-glass\"]){\r\n  --subtle-edge-light:rgba(255,255,255,.56);\r\n  --subtle-edge-shade:rgba(35,38,44,.14);\r\n  --subtle-raised:inset 0 1px 1px var(--subtle-edge-light),inset 0 -1px 2px var(--subtle-edge-shade),0 2px 3px rgba(35,38,44,.12),0 5px 12px rgba(35,38,44,.12);\r\n  --subtle-small:inset 0 1px 1px var(--subtle-edge-light),inset 0 -1px 1px var(--subtle-edge-shade),0 2px 4px rgba(35,38,44,.18);\r\n  --subtle-inset:inset 2px 3px 5px rgba(35,38,44,.24),inset -1px -2px 3px var(--subtle-edge-light);\r\n  --note-editor-depth:var(--subtle-raised);\r\n  --note-editor-inset:var(--subtle-inset);\r\n}\nhtml:root:root:root:root:root:root:root:root:root:is([data-xlyneve-color-theme=\"original\"],[data-xlyneve-color-theme=\"palm-springs\"],[data-xlyneve-color-theme=\"autumn\"],[data-xlyneve-color-theme=\"lake-mist\"],[data-xlyneve-color-theme=\"quiet-stone\"]){\r\n  --matte-raised:inset 0 1px 1px #fff8,inset 0 -1px 2px #51474d18,0 2px 3px #51474d16,2px 4px 8px #51474d20;\r\n  --matte-panel:inset 0 1px 1px #fff8,0 2px 6px #51474d20;\r\n  --matte-well:inset 2px 3px 5px #51474d26,inset -1px -2px 3px #fff9;\r\n  --note-editor-depth:var(--matte-panel);\r\n  --note-editor-inset:var(--matte-well);\r\n  --refresh-depth:var(--matte-raised);\r\n  --note-editor-radius:22px;\r\n}\n","sculpted":"html[data-xlyneve-color-theme=\"sculpted\"]{\r\n      --refresh-cocoa:#39353a;--refresh-rose:#ba928d;--refresh-lime:#b7bdb4;--refresh-stone:#f1e6e8;--refresh-blue:#6dafbf;--refresh-terracotta:#cdb2cb;\r\n      --refresh-edge:rgba(255,255,255,.7);--refresh-depth:12px 16px 30px rgba(57,53,58,.2);--theme-ink:#39353a;\r\n      --quick-panel:linear-gradient(145deg,#f1e6e8,#cdb2cb);--quick-ink:#39353a;--quick-accent:#6dafbf;--quick-accent-ink:#39353a;--quick-soft:rgba(109,175,191,.42);--quick-field:rgba(241,230,232,.9);--quick-edge:rgba(255,255,255,.76);\r\n      --copy-feedback-accent:#6dafbf;--copy-feedback-soft:rgba(186,146,141,.52);--clinical-panel:rgba(241,230,232,.94);--clinical-field:rgba(241,230,232,.9);--clinical-accent:#6dafbf;--clinical-accent-ink:#39353a;--clinical-edge:rgba(255,255,255,.72);\r\n      --homecal-header:linear-gradient(145deg,#6dafbf,#5799a9);--homecal-header-ink:#39353a;--homecal-control:rgba(241,230,232,.88);--homecal-control-ink:#39353a;--homecal-header-edge:rgba(255,255,255,.74);--homecal-today:linear-gradient(145deg,#f1e6e8,#ba928d);--homecal-today-edge:rgba(255,255,255,.8);--homecal-today-shadow:rgba(57,53,58,.22);\r\n    }\nhtml[data-xlyneve-color-theme=\"sculpted\"],html[data-xlyneve-color-theme=\"sculpted\"] body{\r\n      color:#39353a;background-color:#eadde0 !important;\r\n      background-image:radial-gradient(ellipse at 5% 4%,rgba(241,230,232,.98) 0 15%,transparent 34%),radial-gradient(ellipse at 95% 8%,rgba(109,175,191,.52) 0 14%,transparent 38%),radial-gradient(ellipse at 8% 90%,rgba(186,146,141,.42) 0 13%,transparent 36%),radial-gradient(ellipse at 92% 88%,rgba(183,189,180,.52) 0 15%,transparent 40%),linear-gradient(145deg,#f1e6e8 0%,#e4d5da 100%) !important;background-attachment:fixed !important;\r\n    }\nhtml[data-xlyneve-color-theme=\"sculpted\"] body::before{ opacity:.025 !important;filter:sepia(.1) saturate(.62); }\nhtml[data-xlyneve-color-theme=\"sculpted\"]{\r\n      --note-editor-depth:inset 3px 3px 5px rgba(255,255,255,.88),inset -4px -5px 9px rgba(57,53,58,.12),10px 14px 28px rgba(57,53,58,.18),-5px -5px 14px rgba(255,255,255,.62);\r\n      --note-editor-inset:inset 4px 4px 7px rgba(57,53,58,.2),inset -4px -4px 7px rgba(255,255,255,.8);\r\n      --note-editor-radius:24px;\r\n    }\n","pastel-jumper":"html[data-xlyneve-color-theme=\"pastel-jumper\"]{\r\n      --refresh-cocoa:#393644;--refresh-rose:#e7a1a1;--refresh-lime:#b9a6d2;--refresh-stone:#faf6e5;--refresh-blue:#f1edcf;--refresh-terracotta:#b9a6d2;\r\n      --refresh-edge:rgba(255,255,255,.84);--refresh-depth:0 12px 30px rgba(57,54,68,.14);--theme-ink:#393644;\r\n      --quick-panel:linear-gradient(145deg,rgba(250,246,229,.98),rgba(231,161,161,.62));--quick-ink:#393644;--quick-accent:#b9a6d2;--quick-accent-ink:#393644;--quick-soft:rgba(231,161,161,.38);--quick-field:rgba(250,246,229,.9);--quick-edge:rgba(185,166,210,.62);\r\n      --copy-feedback-accent:#b9a6d2;--copy-feedback-soft:rgba(231,161,161,.5);--clinical-panel:rgba(231,161,161,.78);--clinical-field:rgba(250,246,229,.9);--clinical-accent:#b9a6d2;--clinical-accent-ink:#393644;--clinical-edge:rgba(185,166,210,.62);\r\n      --homecal-header:linear-gradient(135deg,rgba(185,166,210,.94),rgba(231,161,161,.8));--homecal-header-ink:#393644;--homecal-control:rgba(250,246,229,.9);--homecal-control-ink:#393644;--homecal-header-edge:rgba(185,166,210,.58);--homecal-today:linear-gradient(145deg,rgba(250,246,229,.98),rgba(241,237,207,.9));--homecal-today-edge:rgba(231,161,161,.58);--homecal-today-shadow:rgba(57,54,68,.16);\r\n    }\nhtml[data-xlyneve-color-theme=\"pastel-jumper\"],html[data-xlyneve-color-theme=\"pastel-jumper\"] body{ color:#393644;background-color:#f1edcf !important;background-image:radial-gradient(circle at 14% 10%,rgba(250,246,229,.98),transparent 34%),radial-gradient(circle at 86% 20%,rgba(231,161,161,.3),transparent 40%),radial-gradient(circle at 18% 86%,rgba(185,166,210,.22),transparent 38%),linear-gradient(180deg,#faf6e5 0%,#f1edcf 58%,#f1edcf 100%) !important;background-attachment:fixed !important; }\nhtml[data-xlyneve-color-theme=\"pastel-jumper\"] body::before{ opacity:.06 !important;filter:sepia(.08) hue-rotate(326deg) saturate(.82); }\nhtml[data-xlyneve-color-theme=\"pastel-jumper\"]{\r\n      --pastel-grain:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='grain'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' opacity='.055' filter='url(%23grain)'/%3E%3C/svg%3E\");\r\n      --pastel-ceramic-raised:inset 2px 2px 3px rgba(255,255,251,.95),inset -3px -4px 5px rgba(98,104,89,.18),0 3px 2px rgba(78,83,70,.2),7px 10px 18px rgba(68,73,59,.23),-5px -5px 12px rgba(255,255,251,.88);\r\n      --pastel-ceramic-pressed:inset 3px 4px 7px rgba(72,81,69,.3),inset -3px -3px 6px rgba(255,255,251,.95);\r\n    }\nhtml[data-xlyneve-color-theme=\"pastel-jumper\"],html[data-xlyneve-color-theme=\"pastel-jumper\"] body{\r\n      background-image:var(--pastel-grain),radial-gradient(circle at 14% 10%,rgba(250,246,229,.98),transparent 34%),radial-gradient(circle at 86% 20%,rgba(231,161,161,.3),transparent 40%),radial-gradient(circle at 18% 86%,rgba(185,166,210,.22),transparent 38%),linear-gradient(180deg,#faf6e5 0%,#f1edcf 58%,#f1edcf 100%) !important;\r\n    }\nhtml[data-xlyneve-color-theme=\"pastel-jumper\"] body::before{ opacity:0 !important; }\nhtml[data-xlyneve-color-theme=\"pastel-jumper\"]{ --note-editor-depth:var(--pastel-ceramic-raised); --note-editor-inset:var(--pastel-ceramic-pressed); --note-editor-radius:22px; }\n"};
  // END GENERATED THEME_BOOT

  const themeCssCacheKey = name => `cep-theme-css:${themeCssVersion}:${name}`;
  const themeCssUrl = name => new URL(`theme-styles/${name}.css?v=${themeCssVersion}`, themeAssetBase).href;
  function cachedThemeCss(name) {
    try {
      const css = sessionStorage.getItem(themeCssCacheKey(name));
      return css?.startsWith('/* CEP theme bundle:') ? css : '';
    } catch { return ''; }
  }
  function cacheThemeCss(name, css) {
    try {
      // Only retain the current build so repeated releases cannot fill storage.
      for (const key of Object.keys(sessionStorage)) {
        if (key.startsWith('cep-theme-css:') && !key.startsWith(`cep-theme-css:${themeCssVersion}:`)) sessionStorage.removeItem(key);
      }
      sessionStorage.setItem(themeCssCacheKey(name), css);
    } catch { /* Styles still work when session storage is unavailable. */ }
  }
  async function prepareThemeCss(name) {
    const cached = cachedThemeCss(name);
    if (cached) return cached;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1800);
    try {
      const response = await fetch(themeCssUrl(name), {signal:controller.signal});
      const css = await response.text();
      if (response.ok && css.startsWith('/* CEP theme bundle:')) { cacheThemeCss(name, css); return css; }
    } catch { /* The selected stylesheet can retry through the normal loader. */ }
    finally { clearTimeout(timeout); }
    return '';
  }
  const cachedCss = cachedThemeCss(selectedTheme);
  let selectedThemeSheet = document.createElement(cachedCss ? 'style' : 'link');
  selectedThemeSheet.id = 'cep-selected-theme-css';
  selectedThemeSheet.dataset.theme = selectedTheme;
  if (cachedCss) selectedThemeSheet.textContent = cachedCss;
  else {
    const boot = document.createElement('style');
    boot.id = 'cep-theme-boot'; boot.textContent = themeBootCss[selectedTheme] || '';
    document.head.appendChild(boot);
    selectedThemeSheet.rel = 'stylesheet';
    selectedThemeSheet.setAttribute('blocking', 'render');
    selectedThemeSheet.href = themeCssUrl(selectedTheme);
    selectedThemeSheet.addEventListener('load', () => {
      document.getElementById('cep-theme-boot')?.remove();
      window.dispatchEvent(new Event('cep-theme-css-ready'));
    }, {once:true});
    selectedThemeSheet.addEventListener('error', () => {
      // Keep the small selected-colour bootstrap; never leave a hidden page.
      window.dispatchEvent(new Event('cep-theme-css-ready'));
    }, {once:true});
  }
  document.head.appendChild(selectedThemeSheet);

  const themeStyle = document.createElement("style");
  themeStyle.id = "xlyneve-color-theme-styles";



  // Default card labels follow their actual themed parent; explicit note colours stay authored.

  // Final overrides include the selectors used by page-specific card themes.










  // Home uses lavender in place of blue, alongside the sage, blush and cream palette.












  // Search cards share the clean raised material, including dynamically added results.












  // Search cards share the clean raised material, including dynamically added results.












  // Search cards share the clean raised material, including dynamically added results.




  // Aurora accents for the universal search and shared header ray menu.


  // Ceramic finish for the existing jumper colours; palette values stay unchanged.




  // Porcelain material and blue/blush accents from the reference.


  // A raised porcelain rim surrounds the recessed face, without an overlay on text.


  // Keep filter pills and search-card edges clean inside scrolling containers.




  // Calendar colours reflect date roles, rather than card order.






  // Task text stays directly on the rounded card, in every calendar theme.


  // Hover definitions use a solid surface so underlying content cannot bleed through.


  // A gentle ceramic rim and shallow inset keep Palm Springs softer than the 5D themes.


  // Note creation and editing always have an opaque, theme-matched surface.


  // Shared SVG media buttons stay recognisable and readable across browsers and themes.


  // Mint Ceramic controls sink into their surface while pressed.


  // Set a readable table default without overriding authored descendant colours.


  // Bare, theme-tinted scrollbar thumbs; no track material or end buttons.
  // Native thin bars bypass custom thumb paint in Chromium; preserve the
  // intentionally hidden navigation/embedded bars while enabling themed paint.


  const headerSelector = [
    ".header",
    ".header-bg",
    ".topbar",
    ".top-bar",
    ".app-header",
    ".page-header",
    "body > header"
  ].join(",");

  const cardSelector = [
    ".message.bot .chatBubble",
    ".note-card",
    ".card",
    ".acc-item",
    ".med-section",
    ".vaccine-section",
    ".vaccine-card",
    ".calculator",
    ".result",
    ".table-mini",
    ".private-note-editor",
    ".editable-checklist",
    ".day:not(.empty):not(.today)",
    ".todo-item:not(.priority)"
  ].join(",");

  const highlightSelector = [
    ".gradient-highlight",
    ".highlight-gradient",
    ".note-gradient-highlight",
    "mark.highlight-hue",
    ".note-text mark",
    ".edit-note mark"
  ].join(",");

  function removeEmptyHighlights(scope) {
    const highlights = [];
    if (scope.nodeType === 1 && scope.matches(highlightSelector)) highlights.push(scope);
    scope.querySelectorAll?.(highlightSelector).forEach((highlight) => highlights.push(highlight));

    highlights.forEach((highlight) => {
      const text = highlight.textContent.replace(/[\s\u200B-\u200D\uFEFF]/g, "");
      const richContent = highlight.querySelector("img, table, svg, video, audio");
      if (text || richContent || !highlight.isConnected) return;
      highlight.replaceWith(...highlight.childNodes);
    });
  }

  // Search uses the existing palette and source order, without loading source records again.
  window.getCepThemePalette = () => palette.map(colour => ({...colour}));
  // Notebook choices include theme accents without recolouring ordinary cards.
  let notePaletteKey='',notePaletteCache=[];
  window.getCepNoteColorPalette = () => {
    const style=getComputedStyle(document.documentElement);
    const accents=['--quick-accent','--clinical-accent','--refresh-rose','--refresh-lime','--refresh-blue','--refresh-terracotta'].map(name=>style.getPropertyValue(name).trim());
    const key=selectedTheme+JSON.stringify(palette)+JSON.stringify(accents);
    if(key===notePaletteKey)return notePaletteCache.map(color=>({...color}));
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    const parse=value=>{if(!value||!CSS.supports('color',value))return null;ctx.fillStyle='#000';ctx.fillStyle=value;const hex=ctx.fillStyle.match(/^#([0-9a-f]{6})$/i);if(hex)return [0,2,4].map(i=>parseInt(hex[1].slice(i,i+2),16));const match=ctx.fillStyle.match(/^rgba?\(([^)]+)\)$/);if(!match)return null;const values=match[1].split(/[,\s/]+/).map(Number);return values.length>3&&values[3]<.99?null:values.slice(0,3);};
    const luminance=rgb=>rgb.map(v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);}).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
    const colors=palette.map(color=>({...color})),seen=new Set(colors.map(color=>{const rgb=parse(color.solid);return rgb?.join(',');}));
    for(const accent of accents){const rgb=parse(accent);if(!rgb||seen.has(rgb.join(',')))continue;seen.add(rgb.join(','));const solid='#'+rgb.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');const ink=luminance(rgb)>.179?'#25232b':'#ffffff';colors.push({solid,rgb:rgb.join(', '),ink,outline:solid});}
    notePaletteKey=key;notePaletteCache=colors;
    return colors.map(color=>({...color}));
  };

  window.getCepNoteColor = note => {
    const choices=window.getCepNoteColorPalette();if(!choices.length)return null;
    if(Number.isInteger(note?.paletteIndex)&&note.paletteIndex>=0){const index=note.paletteIndex%choices.length;return {...choices[index],paletteIndex:index};}
    const saved=note?.color;if(typeof saved!=='string'||!CSS.supports('color',saved))return null;
    const canvas=document.createElement('canvas'),context=canvas.getContext('2d');context.fillStyle=saved;
    const normalized=context.fillStyle.toLowerCase();
    const exact=choices.findIndex(color=>color.solid.toLowerCase()===normalized);
    // Preserve the old swatch's position, but paint it with the current theme.
    const legacy=['#9e8993','#ad9fa6','#c0b7bb','#d5d0d3'].indexOf(normalized);
    const index=exact>=0?exact:(legacy>=0?legacy:hash(normalized))%choices.length;
    return {...choices[index],paletteIndex:index};
  };
  window.getCepSourceCardColour = (file, index, className = "note-card", recordId = "") => {
    if(String(file).toLowerCase()==='chatgptx.html' && recordId)return palette[hash('chatgptx:'+recordId)%palette.length];
    const seed = `${String(file).toLowerCase()}:${Number.isInteger(index) ? index : 0}::${className}`;
    return palette[["bloom-paper","retro-pop","pastel-windows","lemon-ink","pastel-folio","studio-pop","pop-board","notebook-pop","paper-planner","pastel-desktop","mint-desktop","lavender-ink","soft-spectrum","lilac-task","lavender-mint","outline-pop","vintage-pastel","oyster-mist","colour-pop"].includes(selectedTheme) ? Math.abs(Number.isInteger(index) ? index : 0) % palette.length : hash(seed) % palette.length];
  };

  function colorCards(scope, getPageOrder) {
    const cards = [];
    if (scope.nodeType === 1 && scope.matches(cardSelector)) cards.push(scope);
    scope.querySelectorAll(cardSelector).forEach((card) => cards.push(card));

    const pendingCards = cards.filter(card => card.dataset.sharedPaletteColor !== "true");
    if (!pendingCards.length) return;
    // Build the page order once, rather than rescanning the page for every card.
    const pageOrder = getPageOrder ? getPageOrder() : new Map(
      Array.from(document.querySelectorAll(cardSelector), (card, index) => [card, index]));
    cards.forEach((card, index) => {
      // Pinned widgets already carry their source appearance and source palette index.
      if (card.closest(".cep-home-pin") || card.dataset.sharedPaletteColor === "true") return;
      const pageIndex = pageOrder.get(card) ?? -1;
      const seed = `${pageName}:${pageIndex >= 0 ? pageIndex : index}:${card.id}:${card.className}`;
      const chatId=card.matches('.message.bot .chatBubble')?card.dataset.homePinId:'';
      const color = chatId ? window.getCepSourceCardColour('chatgptx.html',0,'note-card',chatId) : palette[["bloom-paper","retro-pop","pastel-windows","lemon-ink","pastel-folio","studio-pop","pop-board","notebook-pop","paper-planner","pastel-desktop","mint-desktop","lavender-ink","soft-spectrum","lilac-task","lavender-mint","outline-pop","vintage-pastel","oyster-mist","colour-pop"].includes(selectedTheme) ? (pageIndex >= 0 ? pageIndex : index) % palette.length : hash(seed) % palette.length];
      card.style.setProperty("--card-glass", `rgba(${color.rgb}, 0.74)`);
      card.style.setProperty("--card-ink", color.ink);
      card.style.setProperty("--card-solid", color.solid);
      if (color.outline) card.style.setProperty("--card-outline",color.outline);
      else card.style.removeProperty("--card-outline");
      if(card.matches('.message.bot .chatBubble')){
        // Chat notes share the selected theme's normal card material.
        card.classList.add('note-card');
        for(const property of ['background','color','border','border-radius','box-shadow','background-image','backdrop-filter','-webkit-backdrop-filter','filter','-webkit-text-fill-color'])card.style.removeProperty(property);
        if (selectedTheme === 'vintage-pastel') {
          card.style.setProperty('background', 'var(--cep-card-surface,#fffdf8)', 'important');
          card.style.setProperty('color', '#3d3c53', 'important');
        }
        window.decorateCepChatNoteTitle(card);
      }
      card.dataset.sharedPaletteColor = "true";
    });
  }



  function waitForThemeAsset(element, create) {
    if (element?.sheet || (element?.tagName === 'SCRIPT' && document.getElementById('cep-night-note-contrast'))) return Promise.resolve();
    return new Promise((resolve,reject) => {
      const target = element || create();
      const timeout = setTimeout(() => { cleanup(); reject(new Error('Theme asset timed out')); }, 3000);
      const cleanup = () => { clearTimeout(timeout); target.removeEventListener('load',loaded); target.removeEventListener('error',failed); };
      const loaded = () => { cleanup(); resolve(); };
      const failed = () => { cleanup(); target.remove(); reject(new Error('Theme asset unavailable')); };
      target.addEventListener('load',loaded,{once:true}); target.addEventListener('error',failed,{once:true});
      if (!element) document.head.appendChild(target);
    });
  }
  function prepareThemeExtras(name) {
    if (name === 'moon-clay') return waitForThemeAsset(document.getElementById('cep-moon-clay-theme'), () => {
      const link=document.createElement('link'); link.id='cep-moon-clay-theme'; link.rel='stylesheet';
      link.href=new URL('moon-clay-theme.css?v=8',themeAssetBase).href; return link;
    });
    if (name === 'midnight-glass') return waitForThemeAsset(document.getElementById('cep-night-note-contrast-script'), () => {
      const script=document.createElement('script'); script.id='cep-night-note-contrast-script';
      script.src=new URL('night-note-contrast.js?v=1',themeAssetBase).href; return script;
    });
    return Promise.resolve();
  }
  function applyLiveTheme(name, css) {
    const sheet=document.createElement('style');
    sheet.id='cep-selected-theme-css'; sheet.dataset.theme=name; sheet.textContent=css;
    selectedThemeSheet.replaceWith(sheet); selectedThemeSheet=sheet;
    document.getElementById('cep-theme-boot')?.remove();
    if (name !== 'moon-clay') document.getElementById('cep-moon-clay-theme')?.remove();
    selectedTheme=name; palette=paletteForTheme(name); applyThemeTokens(); paintHeaders();
    document.querySelectorAll(cardSelector).forEach(card => { delete card.dataset.sharedPaletteColor; });
    colorCards(document);
    window.dispatchEvent(new Event('cep-theme-css-ready'));
  }

  function createThemePicker() {
    const pickerParams=new URLSearchParams(location.search);
    const pickerHash=new URLSearchParams(location.hash.replace(/^#/,''));
    if (pageName !== "home.html" || !themeIsAllowed || document.getElementById("xlyneveThemeControl") ||
        pickerParams.has('homeEmbed') || pickerParams.get('cepSearchEmbed')==='1' || pickerHash.get('cepPreview')==='card') return;

    const control = document.createElement("div");
    control.className = "xlyneve-theme-control";
    control.id = "xlyneveThemeControl";
    // Isolate only the dropdown; the trigger stays in the page’s themed DOM.
    const pickerRoot=control.attachShadow({mode:'open'});
    for(const [name,value] of Object.entries({position:'fixed',top:'max(14px, env(safe-area-inset-top))',left:'auto',right:'max(14px, env(safe-area-inset-right))',bottom:'auto',width:'max-content','max-width':'calc(100vw - 28px)','z-index':'11990'}))control.style.setProperty(name,value,'important');
    const mobileThemeControl = matchMedia('(max-width: 768px)');
    const placeThemeControl = () => control.style.setProperty('position', mobileThemeControl.matches ? 'absolute' : 'fixed', 'important');
    placeThemeControl();
    mobileThemeControl.addEventListener('change', placeThemeControl);
    const pickerStyle=document.createElement('style');
    pickerStyle.textContent=`
      :host{color-scheme:light;color:#29313d;font:13px/1.4 Arial,sans-serif;text-align:left;direction:ltr;}
      *,*::before,*::after{box-sizing:border-box;-webkit-text-fill-color:currentColor;text-shadow:none;letter-spacing:normal;}
      [hidden]{display:none!important;}
      button{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;color:#29313d;font:13px/1.4 Arial,sans-serif;cursor:pointer;-webkit-tap-highlight-color:transparent;}
      button:focus-visible{outline:2px solid #76619e;outline-offset:3px;}
      button:disabled{opacity:.55;cursor:wait;}
      .xlyneve-theme-panel{position:absolute;top:42px;right:0;left:auto;width:min(340px,calc(100vw - 28px));max-height:calc(100dvh - 78px);overflow:auto;overscroll-behavior:contain;padding:16px;background:#fff;color:#29313d;border:1px solid #dde0e7;border-radius:18px;box-shadow:0 12px 36px #17203324,0 2px 6px #1720330d;scrollbar-width:thin;scrollbar-color:#c2c6d1 transparent;}
      .xlyneve-theme-panel[popover]{position:fixed;inset:auto;margin:0;}
      .xlyneve-theme-panel::-webkit-scrollbar{width:6px;background:transparent;}
      .xlyneve-theme-panel::-webkit-scrollbar-thumb{background:#c2c6d1;border-radius:6px;}
      .xlyneve-theme-panel::-webkit-scrollbar-button{display:none;width:0;height:0;}
      .xlyneve-theme-heading{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;}
      .xlyneve-theme-title{margin:0;font:600 15px/1.4 Arial,sans-serif;color:#29313d;}
      .xlyneve-theme-manage{width:28px;height:28px;border:1px solid #e2e4eb;border-radius:8px;background:#f7f8fa;}
      .xlyneve-theme-manage::before{content:'⋯';font-size:20px;line-height:1;}
      .xlyneve-theme-manage[aria-pressed="true"]{background:#eee9f7;border-color:#cfc2e6;}
      .xlyneve-account-actions{display:grid;gap:7px;}
      .xlyneve-account-action{justify-content:space-between;width:100%;padding:11px 12px;border:1px solid #dde0e7;border-radius:10px;background:#f7f8fa;font-weight:600;text-align:left;}
      .xlyneve-account-action:hover{background:#f0ecf8;}
      .xlyneve-account-theme-view{margin-top:14px;border-top:1px solid #dde0e7;padding-top:14px;}
      .xlyneve-theme-list{display:grid;gap:5px;}
      .xlyneve-theme-row{display:flex;align-items:center;gap:6px;min-width:0;}
      .xlyneve-theme-option{flex:1;min-width:0;justify-content:flex-start;gap:10px;padding:10px 9px;border:1px solid transparent;border-radius:10px;background:#fff;text-align:left;}
      .xlyneve-theme-option:hover{background:#f5f5f9;}
      .xlyneve-theme-option[aria-pressed="true"]{background:#f0ecf8;border-color:#d8ccec;}
      .xlyneve-theme-option[aria-pressed="true"]::after{content:'✓';margin-left:auto;color:#6b548d;font-weight:700;}
      .xlyneve-theme-option[aria-busy="true"]{opacity:.6;cursor:wait;}
      .xlyneve-theme-swatches{display:flex;flex:none;gap:3px;max-width:110px;flex-wrap:wrap;}
      .xlyneve-theme-swatch{width:11px;height:17px;display:block;flex:none;border:1px solid #17203318;border-radius:4px;}
      .xlyneve-theme-delete{display:none;flex:none;padding:7px;border:1px solid #eedde1;border-radius:8px;background:#fff6f7;color:#9b3d50;font-size:11px;}
      .is-managing-themes .xlyneve-theme-delete{display:inline-flex;}
      .xlyneve-theme-restore{width:100%;margin-top:12px;padding:8px;border:1px solid #dde0e7;border-radius:9px;background:#f7f8fa;font-size:12px;}
      .xlyneve-theme-status{margin:10px 0 0;color:#677082;font:12px/1.4 Arial,sans-serif;}
      .xlyneve-theme-status:empty{display:none;}
      @media(prefers-reduced-motion:no-preference){button{transition:background-color 120ms ease,transform 120ms ease;}button:active{transform:translateY(1px);}}
    `;


    const toggle = document.createElement("button");
    toggle.className = "xlyneve-theme-button";
    toggle.type = "button";
    toggle.setAttribute("aria-label", "Open account menu");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-controls", "xlyneveThemePanel");
    toggle.title = "Account menu";

    const panel = document.createElement("div");
    panel.className = "xlyneve-theme-panel";
    panel.id = "xlyneveThemePanel";
    panel.hidden = true;
    // The top layer lets the picker sit above Home's overlays and stacking contexts.
    const hasPopover = typeof panel.showPopover === "function" && typeof panel.hidePopover === "function";
    if (hasPopover) panel.setAttribute("popover", "manual");
    panel.setAttribute("role", "group");
    panel.setAttribute("aria-label", "Account menu");


    const actions = document.createElement("div");
    actions.className = "xlyneve-account-actions";
    const chooseTheme = document.createElement("button");
    chooseTheme.type = "button";
    chooseTheme.className = "xlyneve-account-action";
    chooseTheme.textContent = "Theme";
    chooseTheme.setAttribute("aria-expanded", "false");
    chooseTheme.setAttribute("aria-controls", "xlyneveAccountThemeView");
    const signOutAction = document.createElement("button");
    signOutAction.type = "button";
    signOutAction.className = "xlyneve-account-action";
    signOutAction.textContent = "Sign out";
    signOutAction.hidden = true;
    const themeView = document.createElement("div");
    themeView.id = "xlyneveAccountThemeView";
    themeView.className = "xlyneve-account-theme-view";
    themeView.hidden = true;
    actions.append(chooseTheme, signOutAction);
    panel.append(actions, themeView);
    chooseTheme.addEventListener("click", () => {
      const open = themeView.hidden;
      themeView.hidden = !open;
      chooseTheme.setAttribute("aria-expanded", String(open));
      if (open) themeView.querySelector(".xlyneve-theme-option")?.focus();
    });
    const title = document.createElement("p");
    title.className = "xlyneve-theme-title";
    title.textContent = "Colour theme";
    const heading = document.createElement("div");
    heading.className = "xlyneve-theme-heading";
    const manage = document.createElement("button");
    manage.type = "button";
    manage.className = "xlyneve-theme-manage";
    manage.setAttribute("aria-label", "Show or hide theme delete buttons");
    manage.setAttribute("aria-pressed", "false");
    manage.title = "Show delete buttons";
    const setDeleteMode = (open) => {
      panel.classList.toggle("is-managing-themes", open);
      manage.setAttribute("aria-pressed", String(open));
      manage.title = open ? "Hide delete buttons" : "Show delete buttons";
    };
    manage.addEventListener("click", () => setDeleteMode(manage.getAttribute("aria-pressed") !== "true"));
    heading.append(title, manage);
    themeView.appendChild(heading);

    const themeOptions = [
      {
        value: "original",
        label: "Original",
        colors: ["#e5cbcc", "#d3e0df", "#e1e2c3", "#db9e83"]
      },
      {
        value: "berry",
        label: "Berry",
        colors: ["#680044", "#e86598", "#d9bedc", "#ffb82e"]
      },
      {
        value: "autumn",
        label: "Autumn",
        colors: ["#d09b70", "#b29494", "#a88899", "#cfb1c4", "#bdb0c7", "#ebe7e5"]
      },
      {
        value: "hoya",
        label: "Hoya",
        colors: ["#dfc8cd", "#d1e5e5", "#f1ede7", "#edd6c8", "#cad6e1", "#dce3d5"]
      },
      {
        value: "lake-mist",
        label: "Lake Mist",
        colors: ["#bfc6c6", "#f3f2ed", "#dbcad0", "#443d35", "#d6cfca", "#a2ac9e"]
      },
      {
        value: "palm-springs",
        label: "Palm Springs",
        colors: ["#e1d1a6", "#b1bfc1", "#e5cdc8", "#c7d5c7"]
      },
      {
        value: "quiet-stone",
        label: "Quiet Stone",
        colors: ["#a288b7", "#6dafbf", "#ba928d", "#cdb2cb", "#b7bdb4"]
      },
      {
        value: "anatomy",
        label: "Anatomy",
        colors: ["#faf2e8", "#22211f", "#aaa297", "#f6b63f", "#e8dccd"]
      },
      {
        value: "sculpted",
        label: "Sculpted 5D",
        colors: ["#a288b7", "#6dafbf", "#ba928d", "#cdb2cb", "#b7bdb4"]
      },
    ];

    themeOptions.push({value:"vintage-pastel",label:"Vintage Pastel 3D",colors:["#cbc1ed", "#efdfa2", "#afe0db", "#f0c6ad", "#e5d4e8"]});
    themeOptions.push({value:"pastel-windows",label:"Pastel Windows",colors:["#c2e5df","#fbf5e6","#facfcf","#c9f4e7","#e2c9f5","#ffedb6"]});
    themeOptions.push({value:"mint-desktop",label:"Mint Desktop",colors:["#c4e3db","#faf4e4","#33362e","#f2d1d0","#f4d795"]});
    themeOptions.push({value:"pastel-desktop",label:"Pastel Desktop",colors:["#f2d2c3","#d7ccef","#f0cbd6","#f3dfaa","#cbdfee"]});
    themeOptions.push({value:"paper-planner",label:"Paper Planner",colors:["#f7f4e9","#ffe66b","#ffb176","#f58cbb","#9ee2cb","#8fc5f6"]});
    themeOptions.push({value:"bloom-paper",label:"Bloom Paper",colors:["#f4efdf","#ef78a4","#386044","#e7b8bf","#d9c9a9"]});
    themeOptions.push({value:"notebook-pop",label:"Notebook Pop",colors:["#fffaf1","#bda6dc","#f4d66f","#8fcfc0","#edb19e","#a9bcea"]});
    themeOptions.push({value:"lavender-ink",label:"Lavender Ink",colors:["#d4cfd5","#f1ecdd","#30322a","#c2acd0","#8c729f"]});
    themeOptions.push({value:"soft-spectrum",label:"Soft Spectrum",colors:["#e5edf7","#f1a9ea","#bdcbf1","#aee8f2","#ffe077"]});
    themeOptions.push({value:"lilac-task",label:"Lilac Task",colors:["#ffffff","#d8caf1","#c6e7e9","#f7f5a4","#222225"]});
    themeOptions.push({value:"lavender-mint",label:"Lavender & Mint",colors:["#c5bef5","#ffdd91","#7eb796","#fff8ea","#181818"]});
    themeOptions.push({value:"outline-pop",label:"Outline Pop",colors:["#ffffff","#151515","#ffe065","#48beda"]});
    themeOptions.push({value:"mist-sculpture",label:"Mist Sculpture 3D",colors:["#d3d4d7","#c4c1d3","#add0cf","#d3b7c1","#d2dae0","#f1e8c2"]});
    themeOptions.push({value:"clay-relief",label:"Clay Relief 5D",colors:["#b7a6bd","#d8bfae","#ece8e1","#b3a59b","#cbc5c0"]});
    themeOptions.push({value:"moon-clay",label:"Moon Clay",colors:["#e8e8e8","#c7b4d6","#e8b7c2","#edcbb7","#f1e3bd"]});
    themeOptions.push({value:"midnight-glass",label:"Midnight Glass",colors:["#20242c","#56cde5","#9c70e0","#e9edf5"]});
    themeOptions.push({value:"warm-ivory",label:"Warm Ivory",colors:["#e6dfd4","#c4a09b","#a5ae96","#c2aa73","#af969c"]});
    themeOptions.push({value:"cloud-glass",label:"Cloud Glass",colors:["#e4eef9","#eae6fa","#f5e9ed","#e7f0f1"]});
    themeOptions.push({value:"opal-pearl",label:"Opal Pearl 5D",colors:["#e8f1f4","#f4e8ec","#efecf6","#f7f3e5","#c9b67e"]});
    themeOptions.push({value:"pastel-rose-5d",label:"Pastel Rose 5D",colors:["#f3cdd4","#f8e1be","#dfeaf1","#f8aa80","#ce8a9f"]});
    themeOptions.push({value:"pastel-rose-recessed",label:"Pastel Rose Recessed",colors:["#f3cdd4","#f8e1be","#dfeaf1","#f8aa80","#ce8a9f"]});
    themeOptions.push({ value:"lavender-glass", label:"Lavender Glass", colors:["#d7c6ec","#eee7f6","#cfd3f2","#44335d"] });
    themeOptions.push({ value:"grey-lavender", label:"Grey Lavender Glass", colors:["#ebebeb","#f0eff5","#d8cdec","#44335d"] });
    themeOptions.push({ value:"pearl-silver", label:"Silver Pearl Glass", colors:["#ebebeb","#fafaf7","#dfecef","#e2e3ea"] });
    themeOptions.push({ value:"frost-outline", label:"Frost Outline 5D", colors:["#d5e0e8","#66baf0","#9acff2","#b452c9","#2aafc1"] });
    themeOptions.push({ value:"porcelain", label:"Porcelain", colors:["#e9e9e1","#9fb5d1","#e8c2c0"] });
    themeOptions.push({ value:"pop-board", label:"Pop Board", colors:["#ff791c","#b4e2f7","#d8ccf9","#fac8e4","#c0f261","#151515"] });
    themeOptions.push({ value:"studio-pop", label:"Studio Pop", colors:["#f6e9e0","#ef9acc","#c8bddf","#f5ad00","#171717"] });
    themeOptions.push({ value:"pastel-folio", label:"Pastel Folio", colors:["#ffffff","#e8e2ff","#f1fce1","#fce3f6","#e1f4fc","#232229"] });
    themeOptions.push({ value:"lemon-ink", label:"Lemon Ink", colors:["#f9dce4","#ffffdd","#ffea69","#211591"] });
    themeOptions.push({ value:"mint-ceramic", label:"Mint Ceramic 5D", colors:["#dfe8e1","#dde8f1","#e6e0ef","#f0e1e5","#f2efd9"] });
    themeOptions.push({ value:"pastel-jumper", label:"Pastel Jumper", colors:["#b9a6d2", "#e7a1a1", "#f1edcf", "#d8cbe7", "#faf6e5"] });
    const list = document.createElement("div");
    list.className = "xlyneve-theme-list";
    const status = document.createElement("p");
    status.className = "xlyneve-theme-status";
    status.setAttribute("role", "status");
    const restore = document.createElement("button");
    restore.type = "button";
    restore.className = "xlyneve-theme-restore";
    restore.textContent = "Restore deleted themes";
    const drawOptions = () => {
      list.replaceChildren();
      restore.hidden = deletedThemes.size === 0;
      let themeSelectionRequest = 0;
      themeOptions.filter(option => !deletedThemes.has(option.value) && !removedThemes.has(option.value)).forEach((option) => {
      const row = document.createElement("div");
      row.className = "xlyneve-theme-row";

      const button = document.createElement("button");
      button.className = "xlyneve-theme-option";
      button.type = "button";
      button.dataset.theme = option.value;
      button.setAttribute("aria-pressed", String(selectedTheme === option.value));

      const swatches = document.createElement("span");
      swatches.className = "xlyneve-theme-swatches";
      if(option.colors.length>8){swatches.style.display="grid";swatches.style.gridTemplateColumns="repeat(6,12px)";swatches.style.flex="none";}
      swatches.setAttribute("aria-hidden", "true");
      option.colors.forEach((color) => {
        const swatch = document.createElement("span");
        swatch.className = "xlyneve-theme-swatch";
        swatch.style.backgroundColor = color;
        swatches.appendChild(swatch);
      });

      const label = document.createElement("span");
      label.textContent = option.label;
      button.append(swatches, label);
      button.addEventListener("click", async () => {
        const selection = ++themeSelectionRequest;
        if (option.value === selectedTheme) { closePicker(); return; }
        button.setAttribute('aria-busy','true');
        status.textContent = '';
        try {
          const [css] = await Promise.all([prepareThemeCss(option.value), prepareThemeExtras(option.value)]);
          if (selection !== themeSelectionRequest) return;
          if (!css) throw new Error('Theme stylesheet unavailable');
          applyLiveTheme(option.value, css);
          try {
            if (option.value === "original") localStorage.removeItem(themeStorageKey);
            else localStorage.setItem(themeStorageKey, option.value);
          } catch {}
          list.querySelectorAll('.xlyneve-theme-option').forEach(optionButton => {
            optionButton.setAttribute('aria-pressed',String(optionButton.dataset.theme === option.value));
          });
          closePicker();
        } catch {
          if (selection === themeSelectionRequest) status.textContent = 'Theme could not load. Please try again.';
        } finally { button.removeAttribute('aria-busy'); }
      });
      row.appendChild(button);
      if (option.value !== "original") {
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "xlyneve-theme-delete";
        remove.textContent = "Delete";
        remove.setAttribute("aria-label", `Delete ${option.label} theme`);
        remove.title = `Delete ${option.label} from this browser`;
        remove.addEventListener("click", () => {
          const next = new Set(deletedThemes);
          next.add(option.value);
          try { localStorage.setItem(deletedThemeStorageKey, JSON.stringify([...next])); }
          catch { status.textContent = "Could not save the change. Try again."; return; }
          deletedThemes = next;
          if (selectedTheme === option.value) {
            try { localStorage.removeItem(themeStorageKey); } catch {}
            location.reload();
            return;
          }
          drawOptions();
          status.textContent = `${option.label} deleted from this browser.`;
          list.querySelector("button")?.focus();
        });
        row.appendChild(remove);
      }
      list.appendChild(row);
    });
    };
    restore.addEventListener("click", () => {
      try { localStorage.removeItem(deletedThemeStorageKey); }
      catch { status.textContent = "Could not restore themes. Try again."; return; }
      deletedThemes = new Set();
      drawOptions();
      status.textContent = "Deleted themes restored.";
      list.querySelector("button")?.focus();
    });
    themeView.append(list, restore, status);
    drawOptions();

    const closePicker = () => {
      if (panel.hidden) return;
      if (hasPopover) panel.hidePopover();
      else control.style.setProperty("z-index", "11990", "important");
      setDeleteMode(false);
      panel.hidden = true;
      themeView.hidden = true;
      chooseTheme.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-expanded", "false");
    };

    const fitPickerPanel = () => {
      const triggerBox = toggle.getBoundingClientRect();
      const top = triggerBox.bottom + 10;
      panel.style.maxHeight = Math.max(0, innerHeight - top - 14) + "px";
      if (hasPopover) {
        const width = panel.getBoundingClientRect().width;
        const left = triggerBox.left < innerWidth / 2 ? triggerBox.left : triggerBox.right - width;
        panel.style.left = Math.max(0, Math.min(left, innerWidth - width)) + "px";
        panel.style.top = top + "px";
      } else {
        panel.style.top = (top - control.getBoundingClientRect().top) + "px";
      }
    };
    window.addEventListener("resize", () => { if (!panel.hidden) fitPickerPanel(); }, {passive:true});
    toggle.addEventListener("click", () => {
      if (!panel.hidden) {
        closePicker();
        return;
      }
      panel.hidden = false;
      if (hasPopover) panel.showPopover();
      else control.style.setProperty("z-index", "2147483647", "important");
      toggle.setAttribute("aria-expanded", "true");
      fitPickerPanel();
      chooseTheme.focus();
    });
    document.addEventListener("pointerdown", (event) => {
      if (!control.contains(event.target)) closePicker();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || panel.hidden) return;
      closePicker();
      toggle.focus();
    });

    const triggerSlot=document.createElement('slot');triggerSlot.name='theme-trigger';
    toggle.slot='theme-trigger';
    control.append(toggle);
    pickerRoot.append(pickerStyle, triggerSlot, panel);
    document.body.appendChild(control);
    // Reuse the authenticated page action and hide its separate masthead control only on Home.
    const connectSignOut = () => {
      const original = document.querySelector(".cep-sign-out-light");
      if (!original) return false;
      original.style.setProperty("display", "none", "important");
      signOutAction.hidden = false;
      signOutAction.addEventListener("click", () => { closePicker(); original.click(); });
      return true;
    };
    if (!connectSignOut()) {
      const observer = new MutationObserver(() => { if (connectSignOut()) observer.disconnect(); });
      observer.observe(document.body, { childList:true, subtree:true });
    }
  }







  // Embedded Home windows have no material shell; only their actual cards are themed.








  // Editing fields use their own ink rather than the saved card's light ink.



  // Both search locations show a persistent, theme-matched selected mode.



  // Vital-signs reference: theme materials and ink, with no changes to values.



  // Pastel Rose twins: the same palette and layout, with distinct depth.












  // Glossy opal: pearl-inspired colours and reflections over a neutral base.





  // Matte inset wells: a defined inner lip without a broad lower glow.


  // Palm Springs cards keep their palette without the carved corner shadows.


  // ChatGPTX keeps pastel colour at the edge rather than filling the note.



  // Warm Ivory: matte surfaces, fine taupe rims and shallow tactile controls.




  // Home's Sculpted icons use a diffuse matte face with no pressed halo.


  // Cloud Glass: airy blue/lavender frosting, thin white rims and quiet depth.


  // Home search floats directly over the page; use that same backdrop for
  // Cloud Glass lightbulb search so its translucent material is not darkened.


  // Smoked glass with static cyan/violet rims. Editing surfaces remain opaque.




  // Search matches must not inherit the old dark-on-transparent styling.



  // Editor chrome must not inherit saved-card ink or page-local white fills.
  // One scoped ID guard outranks legacy page rules without altering note HTML.
  const editorScopes = [
    '.cep-note-popup', '.pn-edit-popup', '#formEditDialog',
    '.note-card.editing-note', '.note-card.is-editing', '.note-tile.editing',
    '.note-card:has(>.edit-title:not([style*="display: none"]):not([style*="display:none"]))',
    '.file-item.is-editing', '.vaccine-card:has(.edit-notes-box)',
    '.med-card:has([contenteditable="true"])', '.acc-item:has([contenteditable="true"])',
    '.note-card:has(.note-content[contenteditable="true"],.note-text[contenteditable="true"],.editableNote[contenteditable="true"])',
    '#inputGroup', '#nurseFormWrapper', '.input-panel', '#formCard', '#notePanel',
  ];
  const editor = 'html:root body :is(' + editorScopes.join(',') + '):not(#cep-editor-style-exclusion)';
  themeStyle.textContent += `
    ${editor} {
      background:linear-gradient(var(--clinical-panel,#efede8),var(--clinical-panel,#efede8)),#efede8 !important;
      color:var(--theme-ink,#39353a) !important;
      -webkit-text-fill-color:currentColor !important;
      border-color:var(--clinical-edge,#b8b0ac) !important;
      opacity:1 !important; backdrop-filter:none !important; -webkit-backdrop-filter:none !important;
    }
    ${editor} :is([data-popup-content],.pn-edit-fields,.edit-mode,.form-dialog-body,.form-dialog-footer,.edit-main-actions,.edit-table-tools,.editor-buttons,.format-buttons,.formatting-buttons,.cep-pn-editor-toolbar) {
      background:transparent !important; color:var(--theme-ink,#39353a) !important;
      -webkit-text-fill-color:currentColor !important;
    }
    ${editor} :is(label,legend,h2,.table-tools-label,.cep-add-definition-label):not(:where([contenteditable="true"] *)) {
      color:var(--theme-ink,#39353a) !important; -webkit-text-fill-color:currentColor !important;
      text-shadow:none !important;
    }
    ${editor} :is(input:not([type="checkbox"]):not([type="radio"]):not([type="color"]):not([type="file"]),select,textarea,[contenteditable="true"]) {
      background:linear-gradient(var(--clinical-field,#faf9f7),var(--clinical-field,#faf9f7)),#faf9f7 !important;
      color:var(--theme-ink,#39353a) !important; -webkit-text-fill-color:currentColor !important;
      caret-color:var(--theme-ink,#39353a) !important; border-color:var(--clinical-edge,#b8b0ac) !important;
    }
    ${editor} :is(input,textarea)::placeholder {
      color:var(--theme-ink,#39353a) !important; -webkit-text-fill-color:currentColor !important; opacity:.7 !important;
    }
    ${editor} :is(button,[role="button"]):not(.color-btn):not([data-color]):not(.color-swatch) {
      background:linear-gradient(var(--clinical-field,#faf9f7),var(--clinical-field,#faf9f7)),#faf9f7 !important;
      color:var(--theme-ink,#39353a) !important; -webkit-text-fill-color:currentColor !important;
      border-color:var(--clinical-edge,#b8b0ac) !important; text-shadow:none !important;
    }
    ${editor} :is(button,[role="button"]) :is(span,i,svg,path) {
      color:inherit !important; -webkit-text-fill-color:currentColor !important;
    }
    ${editor} button svg [stroke]:not([stroke="none"]) { stroke:currentColor !important; }
    ${editor} button svg [fill]:not([fill="none"]) { fill:currentColor !important; }
    ${editor} :is(button,[role="button"]):is([aria-pressed="true"],.active) {
      outline:2px solid var(--theme-ink,#39353a); outline-offset:1px;
    }
    ${editor} :is(button,input,select,textarea,[contenteditable="true"]):focus-visible {
      outline:2px solid var(--theme-ink,#39353a) !important; outline-offset:2px !important;
    }
    html:root body :is(.cep-note-popup,.pn-edit-popup):not(#cep-editor-style-exclusion) :is(#inputGroup,#nurseFormWrapper,[data-popup-content],.pn-edit-fields) {
      background:transparent !important; border:0 !important; box-shadow:none !important;
    }
  `;

  // Preserve rule order while keeping only shared CSS and the selected theme.
  // This avoids parsing every other palette/material in the browser and search skins.
  // page-theme.js runs in the head: install before body parsing/first paint,
  // rather than waiting for DOMContentLoaded in start().
  document.head.appendChild(themeStyle);

  function paintHeaders() {
    document.querySelectorAll(headerSelector).forEach((header) => {
      if (pageName === "home.html" && header.matches("body > header")) return;
      if (selectedTheme === "vintage-pastel") {
        header.style.setProperty("background", "var(--vintage-header)", "important");
      } else if (selectedTheme === "colour-pop") {
        header.style.setProperty("background", "#e6c3f2", "important");
      } else if (selectedTheme === "moon-clay") {
        header.style.setProperty("background", "var(--moon-base)", "important");
      } else if (selectedTheme === "cloud-glass") {
        header.style.setProperty("background", "var(--cloud-surface)", "important");
      } else if (selectedTheme === "midnight-glass") {
        header.style.setProperty("background", "var(--midnight-surface)", "important");
      } else if (selectedTheme === "opal-pearl") {
        header.style.setProperty("background", "var(--opal-surface)", "important");
      } else if (selectedTheme === "pastel-rose-5d" || selectedTheme === "pastel-rose-recessed") {
        header.style.setProperty("background", "var(--rose-panel)", "important");
      } else if (selectedTheme === "lavender-glass" || selectedTheme === "grey-lavender") {
        header.style.setProperty("background", "var(--duo-material)", "important");
      } else if (selectedTheme === "pearl-silver") {
        header.style.setProperty("background", "var(--pearl-reflection)", "important");
      } else {
        header.style.setProperty("background", `rgba(${pageColor.rgb}, 0.78)`, "important");
        header.style.setProperty("background-image", "none", "important");
      }
      header.style.setProperty("color", pageColor.ink, "important");
    });
  }

  function start() {
    if (!themeStyle.isConnected) document.head.appendChild(themeStyle);
    paintHeaders();
    colorCards(document);
    removeEmptyHighlights(document);
    document.addEventListener("input", (event) => {
      if (event.target?.isContentEditable) removeEmptyHighlights(event.target);
    });
    const observer = new MutationObserver((records) => {
      // All cards inserted in this delivery share the same page-order lookup.
      let pageOrder;
      const getPageOrder = () => pageOrder ||= new Map(
        Array.from(document.querySelectorAll(cardSelector), (card, index) => [card, index]));
      const visited = new Set();
      records.forEach((record) => {
        record.addedNodes.forEach((node) => {
          if (node.nodeType === 1 && node.isConnected && !visited.has(node)) {
            visited.add(node);
            colorCards(node, getPageOrder);
            removeEmptyHighlights(node);
          }
        });
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });
    createThemePicker();
  }

  window.addEventListener("storage", (event) => {
    if (event.key === themeStorageKey || event.key === deletedThemeStorageKey) location.reload();
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();

// Decorate dedicated saved URL controls without changing inline links or navigation.
(() => {
  const selector = '.note-url a[href], a.note-link[href], a.cep-saved-url[href], a.vaccine-link[href]';
  function decorate(root) {
    const links = [...(root.matches?.(selector) ? [root] : []), ...root.querySelectorAll(selector)];
    for (const link of links) {
      if (link.classList.contains('cep-media-link') || link.closest('[contenteditable="true"]')) continue;
      const label = link.textContent.trim().replace(/^🔗\s*/, '');
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      for (const [name,value] of Object.entries({viewBox:'0 0 24 24','aria-hidden':'true',fill:'none',stroke:'currentColor','stroke-width':'1.8','stroke-linejoin':'round'})) svg.setAttribute(name,value);
      for (const d of ['M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71','M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71']) {
        const path = document.createElementNS(svg.namespaceURI,'path'); path.setAttribute('d',d); svg.append(path);
      }
      link.replaceChildren(svg);
      link.classList.add('cep-media-link');
      link.title = /^(Open(?: URL| link)?|URL Link)$/i.test(label) ? 'Open link' : (label || 'Open link');
      link.setAttribute('aria-label',link.title);
    }
  }
  function start() {
    decorate(document);
    new MutationObserver(records => {
      for (const record of records) for (const node of record.addedNodes) {
        if (node.nodeType === 1 && node.isConnected) decorate(node);
      }
    }).observe(document.body,{childList:true,subtree:true});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
})();


// Shared external-link panel is available even on pages with their own theme setup.
(() => {
  if (window.CEPNoteVideoLinks?.version === 3 || document.querySelector('script[data-cep-link-panel-loader]')) return;
  const script = document.createElement('script');
  script.dataset.cepLinkPanelLoader = 'true';
  script.src = new URL('note-video-links.js?v=20261026-safari-1', document.currentScript?.src || location.href).href;
  document.head.appendChild(script);
})();

// Fixed-size note pages use the same typography while adding, editing and viewing.
// These pages have no font-size controls. Keep table typography and headings intact;
// ChatGPTX and other editors with authored font sizes are deliberately outside this rule.
(() => {
  const page = decodeURIComponent(location.pathname.split('/').pop() || '').toLowerCase();
  const settings = {
    'abdo.html': [12, '#note[contenteditable],.note-text'],
    'ecg.html': [12, '#note[contenteditable],.note-text'],
    'hand.html': [12, '#note[contenteditable],.note-text'],
    'lf.html': [12, '#note[contenteditable],.note-text'],
    'sha.html': [12, '#note[contenteditable],.note-text'],
    'spine.html': [12, '#note[contenteditable],.note-text'],
    'urgent_care.html': [12, '#note[contenteditable],.note-text'],
    'face.html': [12, '#note[contenteditable],.note-text'],
    'pn.html': [12, '#nurseNote,.edit-note,.note-content'],
    'clinicalnotes.html': [12.5, '#noteText.editable,.note-content'],
    'info.html': [11, '#noteText.edit-note,.edit-note,.note-text'],
    'practicen.html': [12, '#noteText.edit-note,.edit-note,.note-text'],
    'recalls.html': [12, '#nurseNote,.edit-note,.note-content'],
    'complete-vaccine-info.html': [12, '#notes.vaccine-notes-input,#edit-notes.edit-notes-box']
  };
  // PN has no font-size controls: pasted table text must match its fixed note size.
  // Include PN search cards here so the displayed source size stays consistent.
  const pnTables = 'html:root:root body .cep-search-source[data-source-file="pn.html"] table';
  const tableScopes = page === 'pn.html'
    ? [pnTables, 'html:root:root body :is(#nurseNote,.edit-note,.note-content) table']
    : [pnTables];
  const tableStyle = document.createElement('style');
  tableStyle.id = 'cep-pn-table-typography';
  tableStyle.textContent = tableScopes.flatMap(scope => [scope,scope + ' *']).join(',') + '{font-size:12px !important;-webkit-text-size-adjust:100% !important;text-size-adjust:100% !important;}' +
    (page === 'pn.html' ? 'html:root:root,html:root:root body{-webkit-text-size-adjust:100% !important;text-size-adjust:100% !important;}' : '');
  document.head.append(tableStyle);
  const entry = settings[page];
  if (!entry) return;
  const [size, selectors] = entry;
  const scope = 'html:root:root body :is(' + selectors + ')';
  const style = document.createElement('style');
  style.id = 'cep-fixed-note-typography';
  style.textContent = scope + '{font-size:' + size + 'px !important;}' +
    scope + ' :not(h1,h2,h3,h4,h5,h6,table,table *){font-size:inherit !important;}';
  document.head.append(style);
})();

// Keep newly saved cards on their normal palette; save notices provide feedback.
(function () {
  const style = document.createElement('style');
  style.id = 'cep-saved-note-badge-layout';
  style.textContent = `
    html:root:root:root:root:root:root body .note-card.new-note-highlight::after {
      content:none !important; display:none !important; background:none !important;
      box-shadow:none !important; filter:none !important;
    }
  `;
  document.head.append(style);
})();

// Native inputs do not inherit the rich note editor's font automatically.
(() => {
  const page = decodeURIComponent(location.pathname.split('/').pop() || '').toLowerCase();
  const bodies = {
    'pn.html':'#nurseNote', 'recalls.html':'#nurseNote', 'inr calc.html':'#nurseNote',
    'clinicalnotes.html':'#noteText', 'info.html':'#noteText', 'practicen.html':'#noteText',
    'explain.html':'#noteText', 'forms.html':'#urlNote', 'recall-notes.html':'#noteInput',
    'complete-vaccine-info.html':'#notes.vaccine-notes-input'
  };
  const bodySelector = bodies[page];
  if (!bodySelector) return;
  const titles = 'input#nurseTitle,input#noteTitle,input#urlTitle,input#titleInput,input.edit-title,input[id^="editTitle-"],input[id^="edit-title-"]';
  const vaccineTitles = page === 'complete-vaccine-info.html' ? ',input#name,input#edit-name' : '';
  const style = document.createElement('style');
  style.id = 'cep-note-title-font';
  style.textContent = 'html:root:root:root:root body :is(' + titles + vaccineTitles + ',.note-title[contenteditable="true"]){font-family:var(--cep-note-editor-family,Tahoma,sans-serif) !important;}';
  document.head.append(style);
  const sync = () => {
    const editor = document.querySelector(bodySelector);
    if (editor) document.documentElement.style.setProperty('--cep-note-editor-family',getComputedStyle(editor).fontFamily);
  };
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded',sync,{once:true});
  else sync();
})();

// Rich text within a table follows its own authored foreground colour.
(() => {
  const style=document.createElement('style');style.id='cep-table-authored-colors';
  style.textContent='html:root:root:root:root:root:root:root body table *{-webkit-text-fill-color:currentColor !important;}';
  document.head.append(style);
})();

// Shared phrase-copy editing and viewing across card pages and search.
(() => {const script=document.createElement('script');script.src=new URL('note-copy-text.js?v=14',document.currentScript?.src || location.href).href;document.head.append(script);})();

// Theme cell fills independently of table layout and authored foregrounds.
(() => {
  const page = (location.pathname.split('/').pop() || '').toLowerCase();
  if (['rncnp.html','biosched1.html','recalltracker.html'].includes(page)) return;
  const link = document.createElement('link');
  link.id = 'cep-table-cell-theme'; link.rel = 'stylesheet';
  link.href = new URL('table-cell-theme.css?v=1',document.currentScript?.src || location.href).href;
  document.head.append(link);
  const script = document.createElement('script');
  script.src = new URL('table-cell-theme.js?v=1',document.currentScript?.src || location.href).href;
  document.head.append(script);
})();

// Compact raised Quickies controls in every Home palette; Moon Clay keeps its own palette rules.
(() => {
  if ((location.pathname.split('/').pop() || '').toLowerCase() !== 'home.html') return;
  const scope = 'html:not([data-xlyneve-color-theme="moon-clay"]):not(#quickies-surface):not(#quickies-edge):not(#quickies-size):not(#quickies-dot):not(#quickies-shell) body ';
  const panel = ':is(#quickCalc,#timeCalculator,#quickInteleviewer,#tabletCalculator,#syrupCalculator)';
  const toggle = ':is(.qc-toggle,.qi-toggle,.qt-toggle,.qs-toggle)';
  const borderScope = 'html:not(#quickies-contrast):not(#quickies-palette):not(#quickies-outline):not(#quickies-frame):not(#quickies-visible):not(#quickies-neutral) body ';
  const style = document.createElement('style'); style.id = 'cep-compact-quickies';
  style.textContent = `
    ${scope}${panel}.collapsed {background:transparent !important;background-image:none !important;border:0 !important;box-shadow:none !important;backdrop-filter:none !important;-webkit-backdrop-filter:none !important;}
    ${scope}${panel}.collapsed ${toggle} {
      background:var(--quick-panel,var(--glass-light,#efede8)) !important;background-image:none !important;
      border:2px solid var(--quickies-border,var(--cep-palette-color-1,#e5cbcc)) !important;
      box-shadow:3px 3px 6px #0003,-2px -2px 5px color-mix(in srgb,var(--quick-panel,#efede8) 75%,white) !important;
    }
    ${scope}#timeCalculator {--quickies-border:var(--cep-palette-color-1);}
    ${scope}#quickCalc {--quickies-border:var(--cep-palette-color-2);}
    ${scope}#quickInteleviewer {--quickies-border:var(--cep-palette-color-3);}
    ${scope}#tabletCalculator {--quickies-border:var(--cep-palette-color-1);}
    ${scope}#syrupCalculator {--quickies-border:var(--cep-palette-color-2);}
    ${scope}${panel} ${toggle}::before,${scope}${panel} ${toggle}::after {background:none !important;box-shadow:none !important;border:0 !important;}
    @media(min-width:769px) {
      ${scope}${panel}.collapsed ${toggle} {width:24px !important;height:24px !important;min-width:24px !important;padding:0 !important;border-radius:8px !important;color:transparent !important;-webkit-text-fill-color:transparent !important;text-indent:-9999px !important;}
      ${scope}${panel} ${toggle}::before,${scope}${panel} ${toggle}::after {content:none !important;}
    }
    @media(max-width:768px) {
      ${scope}.dashboard-frequent-section > ${panel}.collapsed ${toggle} {width:100% !important;height:46px !important;padding:5px !important;border-radius:14px !important;font-size:0 !important;}
      ${scope}.dashboard-frequent-section > ${panel}.collapsed ${toggle}::before {position:static !important;display:block !important;width:auto !important;height:auto !important;inset:auto !important;transform:none !important;animation:none !important;text-indent:0 !important;font-size:10px !important;line-height:1.1 !important;color:var(--quick-ink,#39190f) !important;-webkit-text-fill-color:currentColor !important;}
      ${scope}#timeCalculator.collapsed .qc-toggle::before {content:"Time" !important;}
      ${scope}#quickCalc.collapsed .qc-toggle::before {content:"Quick calc" !important;}
      ${scope}#quickInteleviewer.collapsed .qi-toggle::before {content:"Viewer" !important;}
      ${scope}#tabletCalculator.collapsed .qt-toggle::before {content:"Tablets" !important;}
      ${scope}#syrupCalculator.collapsed .qs-toggle::before {content:"Syrups" !important;}
      ${scope}${panel} ${toggle}::after {content:none !important;}
    }
    ${borderScope}${panel}.collapsed ${toggle} {
      border-width:3px !important;
      border-color:color-mix(in srgb,var(--moon-frequent-edge,var(--quickies-border,var(--quick-accent,#a793a3))) 80%,var(--quick-ink,var(--theme-ink,#39190f)) 20%) !important;
    }
    @media(min-width:769px) {
      ${borderScope}${panel}.collapsed ${toggle} {width:22px !important;height:22px !important;min-width:22px !important;box-sizing:border-box !important;}
    }
  `;
  document.head.append(style);
})();

// Home's embedded calendar has no extra surface behind the day and to-do cards.
(() => {
  const page = (location.pathname.split('/').pop() || '').toLowerCase();
  const embedded = page === 'homecal.html' && new URLSearchParams(location.search).get('homeEmbed') === 'today';
  if (page !== 'home.html' && !embedded) return;
  const root = 'html:not(#calendar-shell):not(#calendar-surface):not(#calendar-edge):not(#calendar-depth):not(#calendar-theme)';
  const targets = embedded
    ? [root, root + ' body', root + ' body :is(.calendar-container,.calendar-scroll-glass,.calendar,.todo-container,.todo-list)']
    : [root + ' body #homepage-calendar', root + ' body #homepage-calendar iframe'];
  const style = document.createElement('style'); style.id = 'cep-home-calendar-no-shell';
  style.textContent = targets.join(',') + '{background:transparent !important;background-image:none !important;border:0 !important;box-shadow:none !important;backdrop-filter:none !important;-webkit-backdrop-filter:none !important;}' +
    (embedded ? root + ' body :is(.calendar-container,.todo-container)::before,' + root + ' body :is(.calendar-container,.todo-container)::after{content:none !important;}' : root + ' body #homepage-calendar-resize{opacity:0 !important;background:transparent !important;border:0 !important;box-shadow:none !important;}');
  document.head.append(style);
})();

// Theme and sign-out controls use distinct pairs from the selected palette.
(() => {
  const scope = 'html:not([data-xlyneve-color-theme="moon-clay"]):not(#palette-controls):not(#palette-fill):not(#palette-edge):not(#palette-ink) body ';
  const style = document.createElement('style'); style.id = 'cep-palette-account-controls';
  style.textContent = ['theme','signout'].map(name => scope + (name === 'theme' ? '.xlyneve-theme-button' : '.cep-sign-out-light') + '{background:linear-gradient(135deg,var(--cep-' + name + '-start),var(--cep-' + name + '-end)) !important;border-color:var(--cep-' + name + '-start) !important;color:var(--cep-' + name + '-ink) !important;-webkit-text-fill-color:currentColor !important;}').join('');
  document.head.append(style);
})();

// Home account controls share Moon Clay's compact rounded shape in every palette.
(() => {
  if ((location.pathname.split("/").pop() || "").toLowerCase() !== "home.html") return;
  const style = document.createElement("style"); style.id = "cep-home-account-shape";
  style.textContent = 'html:not(#account-shape):not(#account-radius):not(#account-size):not(#account-edge):not(#account-padding) body :is(.xlyneve-theme-button,.cep-sign-out-light){display:inline-flex !important;align-items:center !important;justify-content:center !important;box-sizing:border-box !important;width:auto !important;height:auto !important;min-width:0 !important;min-height:0 !important;padding:5px 7px !important;border-width:1px !important;border-style:solid !important;border-radius:16px !important;}';
  document.head.append(style);
})();

// Mobile Quickies keep their palette controls without visible text labels.
(() => {
  if ((location.pathname.split('/').pop() || '').toLowerCase() !== 'home.html') return;
  const scope = 'html' + ':not(#cep-mobile-quickies-labels)'.repeat(8) + ' body ';
  const buttons = ':is(#quickCalc,#timeCalculator,#quickInteleviewer,#tabletCalculator,#syrupCalculator).collapsed :is(.qc-toggle,.qi-toggle,.qt-toggle,.qs-toggle)';
  const style = document.createElement('style'); style.id = 'cep-mobile-quickies-no-labels';
  style.textContent = `@media(max-width:768px){
    ${scope}${buttons} {font-size:0!important;}
    ${scope}${buttons}::before {content:none!important;}
  }`;
  document.head.append(style);
})();

// Reserve five adjacent mobile grid cells for the compact Quickies controls.
(() => {
  if ((location.pathname.split('/').pop() || '').toLowerCase() !== 'home.html') return;
  const scope = 'html' + ':not(#cep-mobile-quickies-row)'.repeat(8) + ' body.dashboard-hierarchy-active ';
  const panels = ':is(#quickCalc,#timeCalculator,#quickInteleviewer,#tabletCalculator,#syrupCalculator).collapsed';
  const style = document.createElement('style'); style.id = 'cep-mobile-quickies-row';
  style.textContent = `@media(max-width:768px){
    ${scope}.dashboard-frequent-section {grid-template-columns:minmax(0,1fr) repeat(5,36px) minmax(0,1fr)!important;column-gap:8px!important;}
    ${scope}.dashboard-frequent-section > #timeCalculator.collapsed {grid-column:2!important;}
    ${scope}.dashboard-frequent-section > #quickCalc.collapsed {grid-column:3!important;}
    ${scope}.dashboard-frequent-section > #quickInteleviewer.collapsed {grid-column:4!important;}
    ${scope}.dashboard-frequent-section > #tabletCalculator.collapsed {grid-column:5!important;}
    ${scope}.dashboard-frequent-section > #syrupCalculator.collapsed {grid-column:6!important;}
    ${scope}.dashboard-frequent-section > ${panels} {width:36px!important;min-width:36px!important;height:36px!important;margin:0!important;box-sizing:border-box!important;}
    ${scope}.dashboard-frequent-section > ${panels} :is(.qc-head,.qi-head,.qt-head,.qs-head) {width:36px!important;height:36px!important;padding:0!important;}
    ${scope}.dashboard-frequent-section > ${panels} :is(.qc-toggle,.qi-toggle,.qt-toggle,.qs-toggle) {width:36px!important;min-width:36px!important;height:36px!important;padding:0!important;box-sizing:border-box!important;}
  }`;
  document.head.append(style);
})();

// Keep quick taps visibly pressed across themed cards and controls.
(() => {
  const page = (location.pathname.split('/').pop() || '').toLowerCase();
  if (['rncnp.html','biosched1.html','recalltracker.html'].includes(page)) return;
  const controls = 'button,[role="button"],a[href],summary,input[type="button"],input[type="submit"],.circle,.glass-btn,.header-btn,.add-btn,.card,.note-card,.note-tile,.file-item,.chatBubble,.cep-source-surface,.cep-source-chat,.cep-source-form,.universal-search-native-card,.cep-global-search-result';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const active = new Map();
  const properties = ['box-shadow','scale','translate'];
  function press(event) {
    if (event.type === 'pointerdown' && event.button !== 0) return;
    if (event.type === 'keydown' && (event.repeat || !['Enter',' '].includes(event.key))) return;
    const control = event.target.closest?.(controls);
    if (!control || control.matches(':disabled,[aria-disabled="true"],.cep-copy-text,.cep-pin-zoom-corner,.cep-home-pin-resize,.cep-home-pin-button') ||
        control.closest('[contenteditable="true"],.editing-note,.is-editing') ||
        event.target.closest?.('textarea,select,input:not([type="button"]):not([type="submit"]),[contenteditable="true"]')) return;
    const surface = control.querySelector('.cep-source-surface,.cep-source-notebook,.cep-source-form,.cep-source-chat') || control;
    document.dispatchEvent(new CustomEvent('cep-before-surface-press',{detail:surface}));
    const key = event.type === 'pointerdown' ? 'pointer-' + event.pointerId : 'key-' + event.key;
    active.get(key)?.restore();
    for (const state of active.values()) if (state.surface === surface) state.restore();
    const original = properties.map(name => [name,surface.style.getPropertyValue(name),surface.style.getPropertyPriority(name)]);
    const computed = getComputedStyle(surface);
    const inset = computed.getPropertyValue('--note-editor-inset').trim();
    // Text links in the header press without gaining a surrounding surface.
    if (!control.closest('.top-links')) surface.style.setProperty('box-shadow',
      ['bloom-paper','notebook-pop','paper-planner','pastel-desktop','mint-desktop','pastel-windows'].includes(document.documentElement.dataset.xlyneveColorTheme) ? '1px 1px 0 var(--theme-ink,#33362e)' : (inset && inset !== 'none' ? inset : 'inset 3px 4px 7px rgba(83,98,108,.3),inset -3px -3px 6px rgba(255,255,251,.95)'), 'important');
    if (!motion.matches) {
      const scale = computed.scale === 'none' ? ['1'] : computed.scale.split(' ');
      surface.style.setProperty('scale',scale.map(value => String(Number(value) * .96)).join(' '),'important');
      surface.style.setProperty('translate','0 2px','important');
    }
    let timer;
    const state = { surface, started:performance.now(), restore() {
      clearTimeout(timer);
      for (const [name,value,priority] of original) {
        if (value) surface.style.setProperty(name,value,priority);
        else surface.style.removeProperty(name);
      }
      if (active.get(key) === state) active.delete(key);
    }, release(immediate = false) {
      clearTimeout(timer);
      timer = setTimeout(() => state.restore(),immediate ? 0 : Math.max(0,160 - (performance.now() - state.started)));
    }};
    active.set(key,state);
  }
  function release(event) {
    const key = event.type === 'keyup' ? 'key-' + event.key : 'pointer-' + event.pointerId;
    active.get(key)?.release(event.type === 'pointercancel');
  }
  document.addEventListener('pointerdown',press,{capture:true,passive:true});
  document.addEventListener('keydown',press,true);
  document.addEventListener('pointerup',release,true);
  document.addEventListener('pointercancel',release,true);
  document.addEventListener('keyup',release,true);
  document.addEventListener('cep-before-surface-press',event => {
    for (const state of active.values()) if (state.surface === event.detail) state.restore();
  });
  window.addEventListener('blur',() => { for (const state of active.values()) state.restore(); });
})();

// Saved note cards can be pinned as movable widgets on Home.
(() => {
  const path=(location.pathname.split('/').pop()||'').toLowerCase();
  const pages=new Set(['home.html','home-search-window.html','pn.html','clinicalnotes.html','chatgptx.html','info.html','explain.html','practicen.html','notes.html','recalls.html','ecg.html','urgent_care.html','face.html','hand.html','sha.html','abdo.html','spine.html','lf.html','forms.html']);
  if(!pages.has(path))return;
  const base=document.currentScript?.src||location.href;
  const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('home-card-pins.css?v=14',base).href;document.head.append(css);
  const script=document.createElement('script');script.src=new URL('home-card-pins.js?v=14',base).href;document.head.append(script);
})();

// Hide scrollbar chrome on pinned content while preserving scrolling.
(() => {
  const surfaces = [
    '.cep-home-pin', '.cep-home-pin *',
    '.cep-clinical-pin-preview', '.cep-clinical-search-pins-row',
    '.input-panel:has(#pinnedNotesList .pinned-note)', '#homecal-surface #todoList',
    ':is(.cep-note-popup,.pn-edit-popup):has([data-home-pin-active])',
    '#homepage-notepad-document #notes', '[data-home-pin-active]',
    '[data-home-pin-active] :is(.notes-rich-editor,.note-display,.note-content,.note-text,.cep-search-table-scroll)'
  ].join(',');
  const selector = `body :is(${surfaces})`;
  const style = document.createElement('style');
  style.textContent = `
    html ${selector} { scrollbar-width:none!important; }
    html ${selector}::-webkit-scrollbar { display:none!important; width:0!important; height:0!important; }
  `;
  document.head.append(style);
})();

// Keep mobile writing fields above Safari's focus-zoom threshold.
(() => {
  const style=document.createElement('style');style.id='cep-mobile-writing-size';
  const root='html'+':root'.repeat(24)+':not(#cep-writing-size-a):not(#cep-writing-size-b):not(#cep-writing-size-c):not(#cep-writing-size-d) body ';
  const fields=':is(input:not([type]),input[type="text"],input[type="search"],input[type="email"],input[type="password"],input[type="url"],input[type="tel"],input[type="number"],input[type="date"],input[type="time"],input[type="datetime-local"],textarea,select,[contenteditable="true"],[contenteditable="plaintext-only"])';
  style.textContent='@media(max-width:760px),(hover:none) and (pointer:coarse){'+root+fields+'{font-size: max(16px, 1em)!important;}}';
  document.head.append(style);
})();

/* Palette title bands for saved notes and their search/pinned presentations. */
(() => {
  if ((location.pathname.split('/').pop() || '').toLowerCase() === 'rncnp.html') return;
  const titles='.note-title,.pinned-note-title,.cep-source-title,.cep-source-note-title';
  const surfaces='.note-card,.note-tile,.cep-source-surface,.cep-source-chat';
  const style=document.createElement('style');
  style.id='cep-note-palette-title-bands';
  style.textContent='html:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root body [data-cep-palette-title-band="true"]:not(#cep-note-title-unused){display:block!important;background:var(--cep-note-title-fill)!important;color:var(--cep-note-title-ink)!important;-webkit-text-fill-color:var(--cep-note-title-ink)!important;padding:7px 10px!important;border-radius:6px 6px 0 0!important;margin-bottom:8px!important;box-sizing:border-box!important;text-shadow:none!important;}html:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root body [data-cep-palette-title-band="true"]:not(#cep-note-title-unused) *{color:var(--cep-note-title-ink)!important;-webkit-text-fill-color:var(--cep-note-title-ink)!important;}';
  style.textContent+="html:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:is([data-xlyneve-color-theme=\"pastel-rose-5d\"],[data-xlyneve-color-theme=\"pastel-rose-recessed\"],[data-xlyneve-color-theme=\"hoya\"],[data-xlyneve-color-theme=\"lake-mist\"],[data-xlyneve-color-theme=\"palm-springs\"],[data-xlyneve-color-theme=\"pastel-jumper\"],[data-xlyneve-color-theme=\"mint-ceramic\"],[data-xlyneve-color-theme=\"lemon-ink\"],[data-xlyneve-color-theme=\"pearl-silver\"],[data-xlyneve-color-theme=\"grey-lavender\"],[data-xlyneve-color-theme=\"clay-relief\"],[data-xlyneve-color-theme=\"warm-ivory\"],[data-xlyneve-color-theme=\"cloud-glass\"],[data-xlyneve-color-theme=\"lavender-glass\"],[data-xlyneve-color-theme=\"quiet-stone\"],[data-xlyneve-color-theme=\"mist-sculpture\"]) body :is(.note-title,.pinned-note-title,.cep-source-title,.cep-source-note-title,.cep-chat-note-title):not(#cep-rose-title-unused){background:transparent!important;background-image:none!important;border:0!important;border-bottom:1px solid #000!important;border-radius:0!important;padding:0 0 7px!important;margin-bottom:8px!important;box-shadow:none!important;}html:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root:root[data-xlyneve-color-theme=\"lilac-task\"] body :is(.note-card,.note-tile,.pinned-note,.message.bot .chatBubble,.cep-source-surface,.cep-source-chat):not(#cep-lilac-white-unused):not(#cep-lilac-white-edge):not(#cep-lilac-white-panel):not(#cep-lilac-white-card):not(#cep-lilac-white-5):not(#cep-lilac-white-6):not(#cep-lilac-white-7):not(#cep-lilac-white-8){background:#fff!important;background-image:none!important;}";
  document.head.append(style);
  function rgb(value){
    const hex=String(value).trim().match(/^#([0-9a-f]{6})$/i);
    if(hex)return [0,2,4].map(i=>parseInt(hex[1].slice(i,i+2),16));
    const m=String(value).match(/^rgba?\(([^)]+)\)/);
    return m?m[1].split(/[,\s/]+/).filter(Boolean).slice(0,3).map(Number):null;
  }
  const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
  function paint(title){
    if(title.closest('[contenteditable="true"],.editing-note,.is-editing'))return;
    const theme=document.documentElement.dataset.xlyneveColorTheme;
    const surface=title.closest(surfaces);
    if(!surface || !theme || ["pastel-windows","pastel-desktop","mint-desktop","pastel-rose-5d","pastel-rose-recessed","hoya","lake-mist","palm-springs","pastel-jumper","mint-ceramic","lemon-ink","pearl-silver","grey-lavender","clay-relief","warm-ivory","cloud-glass","lavender-glass","quiet-stone","mist-sculpture"].includes(theme)){
      title.removeAttribute('data-cep-palette-title-band');return;
    }
    const palette=window.getCepThemePalette?.()||[];
    if(!palette.length)return;
    const computed=getComputedStyle(surface),body=rgb(computed.backgroundColor)||rgb(computed.getPropertyValue('--clinical-panel'));
    const solid=computed.getPropertyValue('--card-solid').trim();
    let index=palette.findIndex(c=>c.solid.toLowerCase()===solid.toLowerCase());
    if(index<0)index=Number(surface.dataset.cepPaletteIndex)||0;
    const roseTheme=theme==='pastel-rose-5d'||theme==='pastel-rose-recessed';
    // Rotate through the paired palette instead of collapsing pale rose cards
    // onto the single darkest swatch.
    let colour=palette[(index+(roseTheme?1:0))%palette.length];
    if(theme==='porcelain'){
      const swatches=[{solid:'#9fb5d1',ink:'#353833'},{solid:'#e8c2c0',ink:'#353833'}];
      let seed=0;for(const character of title.textContent.trim())seed=(seed*31+character.codePointAt(0))>>>0;
      colour=swatches[seed%swatches.length];
    }
    if(theme!=='porcelain' && !roseTheme && body && rgb(colour.solid) && distance(rgb(colour.solid),body)<35){
      colour=palette.reduce((best,c)=>rgb(c.solid)&&distance(rgb(c.solid),body)>distance(rgb(best.solid),body)?c:best,colour);
    }
    title.style.setProperty('--cep-note-title-fill',colour.solid);
    title.style.setProperty('--cep-note-title-ink',colour.ink);
    title.dataset.cepPaletteTitleBand='true';
  }
  const pending=new Set();let frame;
  function schedule(scope=document){
    pending.add(scope);
    if(frame)return;
    frame=requestAnimationFrame(()=>{
      frame=0;
      for(const scope of pending){
        if(scope.nodeType===1 && scope.matches(titles))paint(scope);
        scope.querySelectorAll?.(titles).forEach(paint);
      }
      pending.clear();
    });
  }
  function start(){
    schedule();
    new MutationObserver(records=>{
      for(const record of records)for(const node of record.addedNodes)if(node.nodeType===1)schedule(node);
    }).observe(document.body,{subtree:true,childList:true});
  }
  window.addEventListener('cep-theme-css-ready',()=>schedule());
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();


// Shared link icons inherit the selected palette on every page.
(() => {
  if(document.getElementById('cep-themed-link-icons'))return;
  const script=document.createElement('script');script.id='cep-themed-link-icons';
  script.src=new URL('theme-link-icons.js?v=3',document.currentScript?.src||location.href).href;
  document.head.append(script);
})();
