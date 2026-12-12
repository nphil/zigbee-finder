var I=globalThis,j=I.ShadowRoot&&(I.ShadyCSS===void 0||I.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,ae=Symbol(),$e=new WeakMap,O=class{constructor(e,t,r){if(this._$cssResult$=!0,r!==ae)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,t=this.t;if(j&&e===void 0){let r=t!==void 0&&t.length===1;r&&(e=$e.get(t)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),r&&$e.set(t,e))}return e}toString(){return this.cssText}},we=s=>new O(typeof s=="string"?s:s+"",void 0,ae),R=(s,...e)=>{let t=s.length===1?s[0]:e.reduce((r,i,n)=>r+(a=>{if(a._$cssResult$===!0)return a.cssText;if(typeof a=="number")return a;throw Error("Value passed to 'css' function must be a 'css' function result: "+a+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(i)+s[n+1],s[0]);return new O(t,s,ae)},xe=(s,e)=>{if(j)s.adoptedStyleSheets=e.map(t=>t instanceof CSSStyleSheet?t:t.styleSheet);else for(let t of e){let r=document.createElement("style"),i=I.litNonce;i!==void 0&&r.setAttribute("nonce",i),r.textContent=t.cssText,s.appendChild(r)}},oe=j?s=>s:s=>s instanceof CSSStyleSheet?(e=>{let t="";for(let r of e.cssRules)t+=r.cssText;return we(t)})(s):s;var{is:ft,defineProperty:mt,getOwnPropertyDescriptor:gt,getOwnPropertyNames:vt,getOwnPropertySymbols:_t,getPrototypeOf:bt}=Object,V=globalThis,Ae=V.trustedTypes,yt=Ae?Ae.emptyScript:"",$t=V.reactiveElementPolyfillSupport,L=(s,e)=>s,le={toAttribute(s,e){switch(e){case Boolean:s=s?yt:null;break;case Object:case Array:s=s==null?s:JSON.stringify(s)}return s},fromAttribute(s,e){let t=s;switch(e){case Boolean:t=s!==null;break;case Number:t=s===null?null:Number(s);break;case Object:case Array:try{t=JSON.parse(s)}catch{t=null}}return t}},ke=(s,e)=>!ft(s,e),Se={attribute:!0,type:String,converter:le,reflect:!1,useDefault:!1,hasChanged:ke};Symbol.metadata??=Symbol("metadata"),V.litPropertyMetadata??=new WeakMap;var b=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=Se){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let r=Symbol(),i=this.getPropertyDescriptor(e,r,t);i!==void 0&&mt(this.prototype,e,i)}}static getPropertyDescriptor(e,t,r){let{get:i,set:n}=gt(this.prototype,e)??{get(){return this[t]},set(a){this[t]=a}};return{get:i,set(a){let l=i?.call(this);n?.call(this,a),this.requestUpdate(e,l,r)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??Se}static _$Ei(){if(this.hasOwnProperty(L("elementProperties")))return;let e=bt(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(L("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(L("properties"))){let t=this.properties,r=[...vt(t),..._t(t)];for(let i of r)this.createProperty(i,t[i])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[r,i]of t)this.elementProperties.set(r,i)}this._$Eh=new Map;for(let[t,r]of this.elementProperties){let i=this._$Eu(t,r);i!==void 0&&this._$Eh.set(i,t)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let r=new Set(e.flat(1/0).reverse());for(let i of r)t.unshift(oe(i))}else e!==void 0&&t.push(oe(e));return t}static _$Eu(e,t){let r=t.attribute;return r===!1?void 0:typeof r=="string"?r:typeof e=="string"?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,t=this.constructor.elementProperties;for(let r of t.keys())this.hasOwnProperty(r)&&(e.set(r,this[r]),delete this[r]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return xe(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,r){this._$AK(e,r)}_$ET(e,t){let r=this.constructor.elementProperties.get(e),i=this.constructor._$Eu(e,r);if(i!==void 0&&r.reflect===!0){let n=(r.converter?.toAttribute!==void 0?r.converter:le).toAttribute(t,r.type);this._$Em=e,n==null?this.removeAttribute(i):this.setAttribute(i,n),this._$Em=null}}_$AK(e,t){let r=this.constructor,i=r._$Eh.get(e);if(i!==void 0&&this._$Em!==i){let n=r.getPropertyOptions(i),a=typeof n.converter=="function"?{fromAttribute:n.converter}:n.converter?.fromAttribute!==void 0?n.converter:le;this._$Em=i;let l=a.fromAttribute(t,n.type);this[i]=l??this._$Ej?.get(i)??l,this._$Em=null}}requestUpdate(e,t,r,i=!1,n){if(e!==void 0){let a=this.constructor;if(i===!1&&(n=this[e]),r??=a.getPropertyOptions(e),!((r.hasChanged??ke)(n,t)||r.useDefault&&r.reflect&&n===this._$Ej?.get(e)&&!this.hasAttribute(a._$Eu(e,r))))return;this.C(e,t,r)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(e,t,{useDefault:r,reflect:i,wrapped:n},a){r&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,a??t??this[e]),n!==!0||a!==void 0)||(this._$AL.has(e)||(this.hasUpdated||r||(t=void 0),this._$AL.set(e,t)),i===!0&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(t){Promise.reject(t)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[i,n]of this._$Ep)this[i]=n;this._$Ep=void 0}let r=this.constructor.elementProperties;if(r.size>0)for(let[i,n]of r){let{wrapped:a}=n,l=this[i];a!==!0||this._$AL.has(i)||l===void 0||this.C(i,void 0,n,l)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(r=>r.hostUpdate?.()),this.update(t)):this._$EM()}catch(r){throw e=!1,this._$EM(),r}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(t=>t.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(t=>this._$ET(t,this[t])),this._$EM()}updated(e){}firstUpdated(e){}};b.elementStyles=[],b.shadowRootOptions={mode:"open"},b[L("elementProperties")]=new Map,b[L("finalized")]=new Map,$t?.({ReactiveElement:b}),(V.reactiveElementVersions??=[]).push("2.1.2");var de=globalThis,Te=s=>s,q=de.trustedTypes,Ee=q?q.createPolicy("lit-html",{createHTML:s=>s}):void 0,ue="$lit$",y=`lit$${Math.random().toFixed(9).slice(2)}$`,he="?"+y,wt=`<${he}>`,E=document,U=()=>E.createComment(""),F=s=>s===null||typeof s!="object"&&typeof s!="function",pe=Array.isArray,Ne=s=>pe(s)||typeof s?.[Symbol.iterator]=="function",ce=`[ 	
\f\r]`,z=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,Ce=/-->/g,Me=/>/g,k=RegExp(`>|${ce}(?:([^\\s"'>=/]+)(${ce}*=${ce}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),Re=/'/g,Pe=/"/g,De=/^(?:script|style|textarea|title)$/i,fe=s=>(e,...t)=>({_$litType$:s,strings:e,values:t}),p=fe(1),$=fe(2),Lt=fe(3),v=Symbol.for("lit-noChange"),m=Symbol.for("lit-nothing"),He=new WeakMap,T=E.createTreeWalker(E,129);function Oe(s,e){if(!pe(s)||!s.hasOwnProperty("raw"))throw Error("invalid template strings array");return Ee!==void 0?Ee.createHTML(e):e}var Le=(s,e)=>{let t=s.length-1,r=[],i,n=e===2?"<svg>":e===3?"<math>":"",a=z;for(let l=0;l<t;l++){let o=s[l],d,f,c=-1,h=0;for(;h<o.length&&(a.lastIndex=h,f=a.exec(o),f!==null);)h=a.lastIndex,a===z?f[1]==="!--"?a=Ce:f[1]!==void 0?a=Me:f[2]!==void 0?(De.test(f[2])&&(i=RegExp("</"+f[2],"g")),a=k):f[3]!==void 0&&(a=k):a===k?f[0]===">"?(a=i??z,c=-1):f[1]===void 0?c=-2:(c=a.lastIndex-f[2].length,d=f[1],a=f[3]===void 0?k:f[3]==='"'?Pe:Re):a===Pe||a===Re?a=k:a===Ce||a===Me?a=z:(a=k,i=void 0);let u=a===k&&s[l+1].startsWith("/>")?" ":"";n+=a===z?o+wt:c>=0?(r.push(d),o.slice(0,c)+ue+o.slice(c)+y+u):o+y+(c===-2?l:u)}return[Oe(s,n+(s[t]||"<?>")+(e===2?"</svg>":e===3?"</math>":"")),r]},B=class s{constructor({strings:e,_$litType$:t},r){let i;this.parts=[];let n=0,a=0,l=e.length-1,o=this.parts,[d,f]=Le(e,t);if(this.el=s.createElement(d,r),T.currentNode=this.el.content,t===2||t===3){let c=this.el.content.firstChild;c.replaceWith(...c.childNodes)}for(;(i=T.nextNode())!==null&&o.length<l;){if(i.nodeType===1){if(i.hasAttributes())for(let c of i.getAttributeNames())if(c.endsWith(ue)){let h=f[a++],u=i.getAttribute(c).split(y),g=/([.?@])?(.*)/.exec(h);o.push({type:1,index:n,name:g[2],strings:u,ctor:g[1]==="."?G:g[1]==="?"?Q:g[1]==="@"?K:M}),i.removeAttribute(c)}else c.startsWith(y)&&(o.push({type:6,index:n}),i.removeAttribute(c));if(De.test(i.tagName)){let c=i.textContent.split(y),h=c.length-1;if(h>0){i.textContent=q?q.emptyScript:"";for(let u=0;u<h;u++)i.append(c[u],U()),T.nextNode(),o.push({type:2,index:++n});i.append(c[h],U())}}}else if(i.nodeType===8)if(i.data===he)o.push({type:2,index:n});else{let c=-1;for(;(c=i.data.indexOf(y,c+1))!==-1;)o.push({type:7,index:n}),c+=y.length-1}n++}}static createElement(e,t){let r=E.createElement("template");return r.innerHTML=e,r}};function C(s,e,t=s,r){if(e===v)return e;let i=r!==void 0?t._$Co?.[r]:t._$Cl,n=F(e)?void 0:e._$litDirective$;return i?.constructor!==n&&(i?._$AO?.(!1),n===void 0?i=void 0:(i=new n(s),i._$AT(s,t,r)),r!==void 0?(t._$Co??=[])[r]=i:t._$Cl=i),i!==void 0&&(e=C(s,i._$AS(s,e.values),i,r)),e}var W=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:r}=this._$AD,i=(e?.creationScope??E).importNode(t,!0);T.currentNode=i;let n=T.nextNode(),a=0,l=0,o=r[0];for(;o!==void 0;){if(a===o.index){let d;o.type===2?d=new P(n,n.nextSibling,this,e):o.type===1?d=new o.ctor(n,o.name,o.strings,this,e):o.type===6&&(d=new J(n,this,e)),this._$AV.push(d),o=r[++l]}a!==o?.index&&(n=T.nextNode(),a++)}return T.currentNode=E,i}p(e){let t=0;for(let r of this._$AV)r!==void 0&&(r.strings!==void 0?(r._$AI(e,r,t),t+=r.strings.length-2):r._$AI(e[t])),t++}},P=class s{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,r,i){this.type=2,this._$AH=m,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=r,this.options=i,this._$Cv=i?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=C(this,e,t),F(e)?e===m||e==null||e===""?(this._$AH!==m&&this._$AR(),this._$AH=m):e!==this._$AH&&e!==v&&this._(e):e._$litType$!==void 0?this.$(e):e.nodeType!==void 0?this.T(e):Ne(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==m&&F(this._$AH)?this._$AA.nextSibling.data=e:this.T(E.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:r}=e,i=typeof r=="number"?this._$AC(e):(r.el===void 0&&(r.el=B.createElement(Oe(r.h,r.h[0]),this.options)),r);if(this._$AH?._$AD===i)this._$AH.p(t);else{let n=new W(i,this),a=n.u(this.options);n.p(t),this.T(a),this._$AH=n}}_$AC(e){let t=He.get(e.strings);return t===void 0&&He.set(e.strings,t=new B(e)),t}k(e){pe(this._$AH)||(this._$AH=[],this._$AR());let t=this._$AH,r,i=0;for(let n of e)i===t.length?t.push(r=new s(this.O(U()),this.O(U()),this,this.options)):r=t[i],r._$AI(n),i++;i<t.length&&(this._$AR(r&&r._$AB.nextSibling,i),t.length=i)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let r=Te(e).nextSibling;Te(e).remove(),e=r}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},M=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,r,i,n){this.type=1,this._$AH=m,this._$AN=void 0,this.element=e,this.name=t,this._$AM=i,this.options=n,r.length>2||r[0]!==""||r[1]!==""?(this._$AH=Array(r.length-1).fill(new String),this.strings=r):this._$AH=m}_$AI(e,t=this,r,i){let n=this.strings,a=!1;if(n===void 0)e=C(this,e,t,0),a=!F(e)||e!==this._$AH&&e!==v,a&&(this._$AH=e);else{let l=e,o,d;for(e=n[0],o=0;o<n.length-1;o++)d=C(this,l[r+o],t,o),d===v&&(d=this._$AH[o]),a||=!F(d)||d!==this._$AH[o],d===m?e=m:e!==m&&(e+=(d??"")+n[o+1]),this._$AH[o]=d}a&&!i&&this.j(e)}j(e){e===m?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}},G=class extends M{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===m?void 0:e}},Q=class extends M{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==m)}},K=class extends M{constructor(e,t,r,i,n){super(e,t,r,i,n),this.type=5}_$AI(e,t=this){if((e=C(this,e,t,0)??m)===v)return;let r=this._$AH,i=e===m&&r!==m||e.capture!==r.capture||e.once!==r.once||e.passive!==r.passive,n=e!==m&&(r===m||i);i&&this.element.removeEventListener(this.name,this,r),n&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},J=class{constructor(e,t,r){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=r}get _$AU(){return this._$AM._$AU}_$AI(e){C(this,e)}},ze={M:ue,P:y,A:he,C:1,L:Le,R:W,D:Ne,V:C,I:P,H:M,N:Q,U:K,B:G,F:J},xt=de.litHtmlPolyfillSupport;xt?.(B,P),(de.litHtmlVersions??=[]).push("3.3.3");var Ue=(s,e,t)=>{let r=t?.renderBefore??e,i=r._$litPart$;if(i===void 0){let n=t?.renderBefore??null;r._$litPart$=i=new P(e.insertBefore(U(),n),n,void 0,t??{})}return i._$AI(s),i};var me=globalThis,w=class extends b{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=Ue(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return v}};w._$litElement$=!0,w.finalized=!0,me.litElementHydrateSupport?.({LitElement:w});var At=me.litElementPolyfillSupport;At?.({LitElement:w});(me.litElementVersions??=[]).push("4.2.2");var X={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},Y=s=>(...e)=>({_$litDirective$:s,values:e}),H=class{constructor(e){}get _$AU(){return this._$AM._$AU}_$AT(e,t,r){this._$Ct=e,this._$AM=t,this._$Ci=r}_$AS(e,t){return this.update(e,t)}update(e,t){return this.render(...t)}};var Fe=Y(class extends H{constructor(s){if(super(s),s.type!==X.ATTRIBUTE||s.name!=="class"||s.strings?.length>2)throw Error("`classMap()` can only be used in the `class` attribute and must be the only part in the attribute.")}render(s){return" "+Object.keys(s).filter(e=>s[e]).join(" ")+" "}update(s,[e]){if(this.st===void 0){this.st=new Set,s.strings!==void 0&&(this.nt=new Set(s.strings.join(" ").split(/\s/).filter(r=>r!=="")));for(let r in e)e[r]&&!this.nt?.has(r)&&this.st.add(r);return this.render(e)}let t=s.element.classList;for(let r of this.st)r in e||(t.remove(r),this.st.delete(r));for(let r in e){let i=!!e[r];i===this.st.has(r)||this.nt?.has(r)||(i?(t.add(r),this.st.add(r)):(t.remove(r),this.st.delete(r)))}return v}});var{I:St}=ze,Be=s=>s;var Ze=()=>document.createComment(""),N=(s,e,t)=>{let r=s._$AA.parentNode,i=e===void 0?s._$AB:e._$AA;if(t===void 0){let n=r.insertBefore(Ze(),i),a=r.insertBefore(Ze(),i);t=new St(n,a,s,s.options)}else{let n=t._$AB.nextSibling,a=t._$AM,l=a!==s;if(l){let o;t._$AQ?.(s),t._$AM=s,t._$AP!==void 0&&(o=s._$AU)!==a._$AU&&t._$AP(o)}if(n!==i||l){let o=t._$AA;for(;o!==n;){let d=Be(o).nextSibling;Be(r).insertBefore(o,i),o=d}}}return t},x=(s,e,t=s)=>(s._$AI(e,t),s),kt={},Ie=(s,e=kt)=>s._$AH=e,je=s=>s._$AH,ee=s=>{s._$AR(),s._$AA.remove()};var Ve=(s,e,t)=>{let r=new Map;for(let i=e;i<=t;i++)r.set(s[i],i);return r},ge=Y(class extends H{constructor(s){if(super(s),s.type!==X.CHILD)throw Error("repeat() can only be used in text expressions")}dt(s,e,t){let r;t===void 0?t=e:e!==void 0&&(r=e);let i=[],n=[],a=0;for(let l of s)i[a]=r?r(l,a):a,n[a]=t(l,a),a++;return{values:n,keys:i}}render(s,e,t){return this.dt(s,e,t).values}update(s,[e,t,r]){let i=je(s),{values:n,keys:a}=this.dt(e,t,r);if(!Array.isArray(i))return this.ut=a,n;let l=this.ut??=[],o=[],d,f,c=0,h=i.length-1,u=0,g=n.length-1;for(;c<=h&&u<=g;)if(i[c]===null)c++;else if(i[h]===null)h--;else if(l[c]===a[u])o[u]=x(i[c],n[u]),c++,u++;else if(l[h]===a[g])o[g]=x(i[h],n[g]),h--,g--;else if(l[c]===a[g])o[g]=x(i[c],n[g]),N(s,o[g+1],i[c]),c++,g--;else if(l[h]===a[u])o[u]=x(i[h],n[u]),N(s,i[c],i[h]),h--,u++;else if(d===void 0&&(d=Ve(a,u,g),f=Ve(l,c,h)),d.has(l[c]))if(d.has(l[h])){let _=f.get(a[u]),ne=_!==void 0?i[_]:null;if(ne===null){let ye=N(s,i[c]);x(ye,n[u]),o[u]=ye}else o[u]=x(ne,n[u]),N(s,i[c],ne),i[_]=null;u++}else ee(i[h]),h--;else ee(i[c]),c++;for(;u<=g;){let _=N(s,o[g+1]);x(_,n[u]),o[u++]=_}for(;c<=h;){let _=i[c++];_!==null&&ee(_)}return this.ut=a,Ie(s,o),v}});var Tt="zigbee2mqtt/bridge/devices",Et=new Set(["Coordinator","Router","EndDevice","GreenPower"]);function te(s){return`0x${s.trim().toLowerCase().replace(/^0x/,"").replace(/[^0-9a-f]/g,"").padStart(16,"0")}`}function A(s){return typeof s=="string"?s:""}function Ct(s){let e;try{e=JSON.parse(s)}catch{return[]}if(!Array.isArray(e))return[];let t=[];for(let r of e){if(typeof r!="object"||r===null)continue;let i=r,n=A(i.ieee_address),a=Number(i.network_address);if(!n||!Number.isInteger(a)||a<0||a>65535||i.disabled===!0)continue;let l=Et.has(A(i.type))?A(i.type):"Unknown",o=A(i.power_source),d=typeof i.definition=="object"&&i.definition!==null?i.definition:{};t.push({ieee:te(n),nwk:a,name:A(i.friendly_name)||n,type:l,sleepy:l==="EndDevice"&&!/^mains/i.test(o),vendor:A(d.vendor),model:A(d.model),description:A(d.description),area:""})}return t}async function qe(s){let e=new Map,t=s.devices?Object.values(s.devices):null,r=s.areas;if(!t)try{t=await s.callWS({type:"config/device_registry/list"})}catch{return e}if(!r)try{let i=await s.callWS({type:"config/area_registry/list"});r=Object.fromEntries(i.map(n=>[n.area_id,n]))}catch{return e}for(let i of t){if(!i.area_id)continue;let n=r?.[i.area_id]?.name;if(n)for(let[a,l]of i.identifiers??[])a==="mqtt"&&l.startsWith("zigbee2mqtt_")&&e.set(te(l.slice(12)),n)}return e}function We(s,e){return s.connection.subscribeMessage(t=>e(Ct(t.payload)),{type:"mqtt/subscribe",topic:Tt})}function S(s){return`0x${s.toString(16).toUpperCase().padStart(4,"0")}`}function Ge(s){let e=s.trim().replace(/^0x/i,"");return/^[0-9a-f]+$/i.test(e)?e.length<=4?{nwk:parseInt(e,16)}:e.length===16?{ieee:te(e)}:null:null}function Qe(s){let e=[];for(let t of s.split(",")){let r=t.lastIndexOf(":");if(r<0)continue;let i=Ge(t.slice(0,r)),n=Number(t.slice(r+1));!i||!Number.isFinite(n)||e.push({...i,rssi:n})}return e}function re(s){let e={};for(let t of s.split(",")){let r=Ge(t);r&&Object.assign(e,r)}return e.nwk===void 0&&e.ieee===void 0?null:e}function Ke(s){return{short_address:S(s.nwk),ieee_address:s.ieee}}function Je(s,e){return s.ieee!==void 0&&s.ieee===e.ieee||s.nwk!==void 0&&s.nwk===e.nwk}function ve(s,e){if(s.ieee!==void 0)return e.find(t=>t.ieee===s.ieee);if(s.nwk!==void 0)return e.find(t=>t.nwk===s.nwk)}function Xe(s){return s.filter(e=>e.type!=="Coordinator").sort((e,t)=>Number(t.sleepy)-Number(e.sleepy)||e.name.localeCompare(t.name,void 0,{numeric:!0,sensitivity:"base"}))}function Ye(s,e){let t=e.toLowerCase().split(/\s+/).filter(Boolean);return t.length===0?[...s]:s.filter(r=>{let i=[r.name,r.area,r.vendor,r.model,r.description,r.ieee,S(r.nwk),r.sleepy?"battery":"mains"].join(" ").toLowerCase();return t.every(n=>i.includes(n))})}var _e="_target_rssi";function tt(s,e){let t=e?.trim().replace(/^sensor\./,"").replace(/_target_rssi$/,""),r=null;if(t)r=s.states[`sensor.${t}${_e}`]?t:null;else for(let a of Object.keys(s.states)){if(!a.startsWith("sensor.")||!a.endsWith(_e))continue;let l=a.slice(7,a.length-_e.length);if(s.states[`sensor.${l}_smoothed_rssi`]&&s.states[`sensor.${l}_near_you`]){r=l;break}}if(!r)return null;let i=Object.keys(s.services.esphome??{}),n=a=>{if(i.includes(`${r}_${a}`))return`${r}_${a}`;let o=i.filter(d=>d.endsWith(`_${a}`)).filter(d=>i.includes(`${d.slice(0,-a.length)}${a==="track"?"stop":"track"}`));return o.length===1?o[0]??null:null};return{prefix:r,rssi:`sensor.${r}_target_rssi`,smoothed:`sensor.${r}_smoothed_rssi`,lastHeard:`sensor.${r}_last_heard`,perMinute:`sensor.${r}_frames_per_minute`,status:`sensor.${r}_status`,nearby:`sensor.${r}_near_you`,target:`sensor.${r}_target`,trackService:n("track"),stopService:n("stop")}}function se(s){if(!s||s.state==="unknown"||s.state==="unavailable"||s.state==="")return null;let e=Number(s.state);return Number.isFinite(e)?e:null}function et(s){return!s||s.state==="unknown"||s.state==="unavailable"?"":s.state}function rt(s,e){let t=s.states[e.status],r=s.states[e.smoothed],i=t?.state??"",n=i==="idle"||i==="listening"||i==="hearing"||i==="radio error";return{online:!!t&&t.state!=="unavailable",status:n?i:"",target:et(s.states[e.target])||"none",smoothed:se(r),raw:se(s.states[e.rssi]),lastHeard:se(s.states[e.lastHeard]),perMinute:se(s.states[e.perMinute]),nearby:et(s.states[e.nearby]),smoothedAt:r&&Date.parse(r.last_updated)||0}}var be={none:"Listening",cold:"Cold",cool:"Cool",warm:"Warm",hot:"Hot",close:"Very close"};function ie(s){return s===null||!Number.isFinite(s)?0:Math.min(1,Math.max(0,(s- -95)/60))}function st(s,e){return e?s<.25?"cold":s<.45?"cool":s<.65?"warm":s<.85?"hot":"close":"none"}function it(s,e,t,r=3e4){let i=s.filter(n=>e-n.t<=r&&n.t<e);return i.push({t:e,v:t}),i}function nt(s,e,t=1e4,r=2){let i=s.filter(o=>e-o.t<=t),n=i[0],a=i[i.length-1];if(!n||!a||i.length<2||a.t-n.t<3e3)return null;let l=a.v-n.v;return l>=r?"warmer":l<=-r?"colder":"steady"}function at(s){let e=Math.min(1,Math.max(0,s));return Math.round(1100-e*980)}function ot(s){return s.heard?s.lastHeardSeconds!==null&&s.lastHeardSeconds>30?s.sleepy?`Quiet for ${Math.round(s.lastHeardSeconds)} seconds. Battery devices go silent between messages: keep walking, or press its button.`:`Quiet for ${Math.round(s.lastHeardSeconds)} seconds. The reading below is the last one heard.`:s.lvl>=.85?"Very close. Look within a couple of metres, behind and inside things.":s.trend==="warmer"?"Getting warmer. Keep going this way.":s.trend==="colder"?"Getting colder. Turn around or try another direction.":s.trend==="steady"?"Holding steady. Take a few steps in a new direction.":"Walk slowly. The needle moves a few seconds after you do.":s.sleepy?"Nothing heard yet. A battery device only speaks now and then: press its button, or give it a minute.":"Nothing heard yet. Give it a minute; walk a little and check again."}var lt=R`
  :host {
    /* Roles resolved from the active HA theme */
    --lu-accent: var(--primary-color);
    --lu-accent-ink: var(--text-primary-color, var(--primary-text-color));
    --lu-ink: var(--primary-text-color);
    --lu-ink-2: var(--secondary-text-color, var(--primary-text-color));
    --lu-ink-3: var(--disabled-text-color, var(--secondary-text-color));
    --lu-positive: var(--success-color, var(--primary-color));
    --lu-warning: var(--warning-color, var(--primary-color));
    --lu-danger: var(--error-color, var(--primary-color));
    --lu-info: var(--info-color, var(--primary-color));
    --lu-canvas: var(--primary-background-color);
    --lu-card: var(--ha-card-background, var(--card-background-color));
    --lu-edge: var(--ha-card-border-color, var(--divider-color));

    /* Surfaces derived from the theme's own ink so they read on dark, light and glass hosts */
    --lu-tile: color-mix(in srgb, var(--primary-text-color) 6%, transparent);
    --lu-glass-raised: color-mix(in srgb, var(--primary-text-color) 10%, transparent);
    --lu-edge-raised: color-mix(in srgb, var(--primary-text-color) 22%, transparent);
    --lu-well: color-mix(in srgb, var(--primary-text-color) 9%, transparent);
    --lu-well-edge: color-mix(in srgb, var(--primary-text-color) 14%, transparent);
    --lu-track-off: color-mix(in srgb, var(--primary-text-color) 16%, transparent);
    --lu-track-readable: color-mix(in srgb, var(--primary-text-color) 60%, transparent);
    --lu-accent-soft: color-mix(in srgb, var(--primary-color) 18%, transparent);
    --lu-accent-wash: color-mix(in srgb, var(--primary-color) 12%, transparent);
    --lu-scrim: color-mix(in srgb, var(--primary-background-color) 62%, transparent);
    --lu-hover-wash: color-mix(in srgb, var(--primary-text-color) 5%, transparent);
    --lu-focus-wash: color-mix(in srgb, var(--primary-text-color) 8%, transparent);
    --lu-selected-wash: color-mix(in srgb, var(--primary-text-color) 7%, transparent);
    --lu-disabled-opacity: 0.55;

    /* Light: one source, upper left */
    --lu-shade: color-mix(in srgb, #000 26%, transparent);
    --lu-light: color-mix(in srgb, #fff 9%, transparent);
    --lu-highlight-rest: inset 0 1px 0 color-mix(in srgb, var(--primary-text-color) 6%, transparent);
    --lu-highlight-raised: inset 0 1px 0 color-mix(in srgb, var(--primary-text-color) 18%, transparent);
    --lu-shadow-rest: var(--ha-card-box-shadow, none);
    --lu-shadow-raised: 2px 2px 4px var(--lu-shade);
    --lu-shadow-overlay: 0 18px 48px color-mix(in srgb, #000 38%, transparent);
    --lu-inset: inset 2px 2px 4px var(--lu-shade), inset -1px -1px 2px var(--lu-light);
    --lu-focus-landing: inset 0 -3px 0 0 var(--lu-ink);

    /* Space: four-pixel grid */
    --lu-space-1: 4px;
    --lu-space-2: 8px;
    --lu-space-3: 12px;
    --lu-space-4: 16px;
    --lu-space-5: 20px;
    --lu-space-6: 24px;
    --lu-space-7: 32px;
    --lu-space-8: 40px;

    /* Shape stays concentric with the host card's radius */
    --lu-radius-sheet: var(--ha-card-border-radius, 28px);
    --lu-radius-card: var(--ha-card-border-radius, 24px);
    --lu-radius-tile: max(calc(var(--lu-radius-card) - 4px), 8px);
    --lu-radius-row: max(calc(var(--lu-radius-card) - 6px), 8px);
    --lu-radius-control: max(calc(var(--lu-radius-card) - 10px), 6px);
    --lu-radius-pill: 999px;
    --lu-target: 48px;

    /* Type: host font, Lucent HA-profile scale (card headings sit one step below panel headings) */
    --lu-font: var(--ha-font-family-body, var(--paper-font-body1_-_font-family, inherit));
    --lu-type-display: 40px;
    --lu-type-title: 20px;
    --lu-type-body: 16px;
    --lu-type-label: 14px;
    --lu-type-caption: 12px;

    /* Motion: settling durations, not delays */
    --lu-ease: cubic-bezier(0.33, 1, 0.68, 1);
    --lu-ease-press: cubic-bezier(0.2, 0, 0, 1);
    --lu-ease-exit: cubic-bezier(0.4, 0, 1, 1);
    --lu-motion-press: 90ms;
    --lu-motion-label: 120ms;
    --lu-motion-focus: 150ms;
    --lu-motion-card: 180ms;
    --lu-motion-layer: 220ms;
    --lu-motion-exit: 180ms;
    --lu-hold: 1500ms;
    --lu-scale-pressed: 0.97;
    --lu-travel-layer: 16px;
  }

  @media (prefers-reduced-motion: reduce) {
    :host {
      --lu-scale-pressed: 1;
      --lu-travel-layer: 0px;
      --lu-motion-press: 0ms;
      --lu-motion-focus: 0ms;
      --lu-motion-card: 0ms;
      --lu-motion-layer: 120ms;
      --lu-motion-exit: 120ms;
    }
  }
`,ct=R`
  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }
  button {
    font: inherit;
    color: inherit;
    -webkit-tap-highlight-color: transparent;
  }
  .fx:focus-visible,
  button:focus-visible,
  [role="radio"]:focus-visible,
  [role="tab"]:focus-visible,
  [role="slider"]:focus-visible {
    outline: 2px solid transparent;
    outline-offset: 2px;
    background-image: linear-gradient(var(--lu-focus-wash), var(--lu-focus-wash));
    box-shadow: var(--lu-focus-landing);
  }
  @media (forced-colors: active) {
    .fx:focus-visible,
    button:focus-visible,
    [role="radio"]:focus-visible,
    [role="tab"]:focus-visible,
    [role="slider"]:focus-visible {
      outline-color: Highlight;
    }
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
    border: 0;
  }
`;var dt=[lt,ct,R`
    :host {
      display: block;
      font-family: var(--lu-font);
      color: var(--lu-ink);
      --zf-cold: #3b82f6;
      --zf-cool: #14b8a6;
      --zf-warm: #eab308;
      --zf-hot: #f97316;
      --zf-close: #ef4444;
    }
    ha-card {
      display: block;
      overflow: hidden;
    }
    .wrap {
      display: grid;
      gap: var(--lu-space-4);
      padding: var(--lu-space-4);
      min-width: 0;
    }
    h2,
    h3,
    p {
      margin: 0;
    }
    ul {
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .title {
      font-size: var(--lu-type-title);
      font-weight: 600;
      line-height: 1.25;
      overflow-wrap: anywhere;
    }
    .eyebrow {
      font-size: var(--lu-type-label);
      color: var(--lu-ink-2);
    }
    .sub,
    .muted,
    .count {
      font-size: var(--lu-type-label);
      line-height: 1.4;
      color: var(--lu-ink-2);
    }
    .head {
      display: grid;
      gap: var(--lu-space-1);
    }

    /* Messages and notices */
    .message {
      display: grid;
      gap: var(--lu-space-1);
      padding: var(--lu-space-4);
      border-radius: var(--lu-radius-tile);
      background: var(--lu-tile);
      line-height: 1.45;
    }
    .message p {
      color: var(--lu-ink-2);
      font-size: var(--lu-type-label);
    }
    .notice {
      padding: var(--lu-space-3) var(--lu-space-4);
      border-radius: var(--lu-radius-tile);
      background: color-mix(in srgb, var(--lu-danger) 14%, transparent);
      font-size: var(--lu-type-label);
      line-height: 1.45;
    }

    /* Search */
    .search {
      display: flex;
      align-items: center;
      gap: var(--lu-space-2);
      min-height: var(--lu-target);
      padding: 0 var(--lu-space-4);
      border-radius: var(--lu-radius-control);
      background: var(--lu-well);
      box-shadow: var(--lu-inset);
    }
    .search:focus-within {
      background-image: linear-gradient(var(--lu-focus-wash), var(--lu-focus-wash));
      box-shadow: var(--lu-inset), var(--lu-focus-landing);
    }
    .search input {
      flex: 1;
      min-width: 0;
      min-height: var(--lu-target);
      border: 0;
      outline: 0;
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: var(--lu-type-body);
    }
    .search input::placeholder {
      color: var(--lu-ink-3);
    }
    .icon {
      width: 24px;
      height: 24px;
      flex: none;
      fill: currentColor;
    }

    /* Rows (device picker and near-you list) */
    .list {
      display: grid;
      gap: var(--lu-space-2);
    }
    .row {
      display: flex;
      align-items: center;
      gap: var(--lu-space-3);
      width: 100%;
      min-height: 56px;
      padding: var(--lu-space-2) var(--lu-space-4);
      border: 0;
      border-radius: var(--lu-radius-row);
      background: var(--lu-tile);
      color: inherit;
      text-align: left;
      cursor: pointer;
      transition: transform var(--lu-motion-press) var(--lu-ease-press), background-color var(--lu-motion-label) var(--lu-ease);
    }
    .row.static {
      cursor: default;
    }
    button.row:hover {
      background-color: var(--lu-hover-wash);
    }
    button.row:active,
    .btn:active,
    .switch:active {
      transform: scale(var(--lu-scale-pressed));
    }
    .row-main {
      display: grid;
      flex: 1;
      min-width: 0;
      gap: 2px;
    }
    .row-name {
      font-size: var(--lu-type-body);
      font-weight: 500;
      line-height: 1.3;
      overflow-wrap: anywhere;
    }
    .row-sub {
      font-size: var(--lu-type-label);
      line-height: 1.3;
      color: var(--lu-ink-2);
      overflow-wrap: anywhere;
    }
    .tag {
      flex: none;
      padding: 2px var(--lu-space-2);
      border-radius: var(--lu-radius-pill);
      background: var(--lu-accent-soft);
      font-size: var(--lu-type-caption);
      line-height: 1.5;
    }
    .row .icon {
      width: 20px;
      height: 20px;
      color: var(--lu-ink-3);
    }

    /* Finder header */
    .bar {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      justify-content: space-between;
      gap: var(--lu-space-3);
    }
    .bar-text {
      display: grid;
      flex: 1 1 180px;
      min-width: 0;
      gap: 2px;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--lu-space-2);
      min-height: var(--lu-target);
      padding: 0 var(--lu-space-4);
      border: 0;
      border-radius: var(--lu-radius-control);
      background: var(--lu-glass-raised);
      box-shadow: var(--lu-highlight-raised), var(--lu-shadow-raised);
      font-size: var(--lu-type-label);
      font-weight: 500;
      cursor: pointer;
      transition: transform var(--lu-motion-press) var(--lu-ease-press);
    }

    /* Gauge */
    .gauge {
      position: relative;
      width: 100%;
      max-width: 360px;
      margin: 0 auto;
    }
    .gauge svg {
      display: block;
      width: 100%;
      height: auto;
      overflow: visible;
    }
    .arc-track,
    .arc-fill {
      fill: none;
      stroke-width: 18;
      stroke-linecap: round;
    }
    .arc-track {
      stroke: var(--lu-track-off);
    }
    .arc-fill {
      transition: stroke-dasharray var(--lu-motion-layer) var(--lu-ease), opacity var(--lu-motion-layer) var(--lu-ease);
    }
    .gauge.idle .arc-fill {
      opacity: 0;
    }
    .knob-turn {
      transform-origin: 120px 120px;
      transition: transform var(--lu-motion-layer) var(--lu-ease);
    }
    .gauge-knob {
      fill: var(--lu-card);
      stroke: var(--lu-ink);
      stroke-width: 3;
    }
    .gauge.idle .gauge-knob {
      stroke: var(--lu-ink-3);
    }
    .gauge-text {
      position: absolute;
      left: 18%;
      right: 18%;
      bottom: 2%;
      display: grid;
      justify-items: center;
      gap: 2px;
      text-align: center;
    }
    .band {
      display: inline-flex;
      align-items: center;
      gap: var(--lu-space-2);
      font-size: clamp(24px, 8vw, 32px);
      font-weight: 600;
      line-height: 1.1;
    }
    .dot {
      width: 12px;
      height: 12px;
      flex: none;
      border-radius: 50%;
      background: var(--lu-ink-3);
    }
    .gauge.cold .dot { background: var(--zf-cold); }
    .gauge.cool .dot { background: var(--zf-cool); }
    .gauge.warm .dot { background: var(--zf-warm); }
    .gauge.hot .dot { background: var(--zf-hot); }
    .gauge.close .dot { background: var(--zf-close); }
    .reading {
      font-size: var(--lu-type-label);
      color: var(--lu-ink-2);
    }
    .trend {
      display: inline-flex;
      align-items: center;
      gap: var(--lu-space-1);
      font-size: var(--lu-type-label);
      font-weight: 500;
    }
    .trend .icon {
      width: 18px;
      height: 18px;
    }
    .hint {
      text-align: center;
      font-size: var(--lu-type-body);
      line-height: 1.45;
      overflow-wrap: anywhere;
    }

    /* Tiles */
    .tiles {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: var(--lu-space-2);
    }
    .tile {
      display: grid;
      align-content: start;
      gap: 2px;
      min-width: 0;
      padding: var(--lu-space-3);
      border-radius: var(--lu-radius-tile);
      background: var(--lu-tile);
    }
    .tile-label {
      font-size: var(--lu-type-caption);
      color: var(--lu-ink-2);
    }
    .tile-value {
      font-size: var(--lu-type-label);
      font-weight: 600;
      line-height: 1.3;
      overflow-wrap: anywhere;
    }

    /* Sound switch */
    .switch {
      display: flex;
      align-items: center;
      gap: var(--lu-space-3);
      width: 100%;
      min-height: 56px;
      padding: var(--lu-space-2) var(--lu-space-4);
      border: 0;
      border-radius: var(--lu-radius-row);
      background: var(--lu-tile);
      text-align: left;
      cursor: pointer;
      transition: transform var(--lu-motion-press) var(--lu-ease-press);
    }
    .switch-text {
      display: grid;
      flex: 1;
      min-width: 0;
    }
    .switch-title {
      font-size: var(--lu-type-body);
      font-weight: 500;
    }
    .switch-sub {
      font-size: var(--lu-type-label);
      color: var(--lu-ink-2);
    }
    .track {
      position: relative;
      flex: none;
      width: 48px;
      height: 28px;
      border-radius: var(--lu-radius-pill);
      background: var(--lu-track-off);
      transition: background-color var(--lu-motion-label) var(--lu-ease);
    }
    .knob {
      position: absolute;
      top: 3px;
      left: 3px;
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: var(--lu-ink);
      transition: transform var(--lu-motion-label) var(--lu-ease);
    }
    .switch[aria-checked="true"] .track {
      background: var(--lu-accent);
    }
    .switch[aria-checked="true"] .knob {
      transform: translateX(20px);
      background: var(--lu-accent-ink);
    }

    /* Near you */
    .nearby {
      display: grid;
      gap: var(--lu-space-2);
    }
    .nearby h3 {
      font-size: var(--lu-type-body);
      font-weight: 600;
    }
    .meter {
      flex: none;
      width: 48px;
      height: 6px;
      border-radius: var(--lu-radius-pill);
      background: var(--lu-track-off);
      overflow: hidden;
    }
    .meter-fill {
      display: block;
      height: 100%;
      border-radius: inherit;
      background: var(--lu-accent);
    }
    .dbm {
      flex: none;
      min-width: 58px;
      text-align: right;
      font-size: var(--lu-type-label);
      color: var(--lu-ink-2);
    }

    @media (max-width: 359px) {
      .meter {
        display: none;
      }
    }
  `];var ut=Math.PI*96,ht="M 24 120 A 96 96 0 0 1 216 120",Mt={search:$`<path d="M10 4a6 6 0 1 0 3.7 10.7l4.8 4.8 1.4-1.4-4.8-4.8A6 6 0 0 0 10 4Zm0 2a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z"/>`,back:$`<path d="m14.5 5.5-1.4-1.4L5.2 12l7.9 7.9 1.4-1.4L8 12l6.5-6.5Z"/>`,chevron:$`<path d="m9.5 5.5 1.4-1.4 7.9 7.9-7.9 7.9-1.4-1.4L16 12 9.5 5.5Z"/>`,up:$`<path d="M12 4 5 11l1.4 1.4L11 7.8V20h2V7.8l4.6 4.6L19 11l-7-7Z"/>`,down:$`<path d="M12 20l7-7-1.4-1.4L13 16.2V4h-2v12.2l-4.6-4.6L5 13l7 7Z"/>`,steady:$`<path d="M5 11h14v2H5z"/>`,sound:$`<path d="M4 9v6h4l5 4V5L8 9H4Zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4ZM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6Z"/>`};function Z(s){return p`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${Mt[s]}</svg>`}function Rt(s){return s===null?"Not yet":s<1.5?"Just now":s<60?`${Math.round(s)} s ago`:`${Math.floor(s/60)} min ago`}function Pt(s,e){return s===e?!0:!s||!e?!1:Object.keys(s).every(t=>s[t]===e[t])}var pt=6e3,D=class extends w{constructor(){super();this._history=[];this._lastSmoothedAt=0;this._lastTarget="none";this._subscribing=!1;this._areas=new Map;this._beepLoop=()=>{if(window.clearTimeout(this._beepTimer),!this._sound)return;let t=this._snap,r=ie(t?.smoothed??null),i=t?.status==="hearing"&&t.lastHeard!==null&&t.lastHeard<=30;i&&r>.1&&this._beep(r),this._beepTimer=window.setTimeout(this._beepLoop,i?at(r):500)};this._refs=null,this._snap=null,this._devices=null,this._devicesError="",this._query="",this._pending=null,this._leaving=!1,this._notice="",this._sound=!1}static getStubConfig(){return{}}setConfig(t){if(t===null||typeof t!="object")throw new Error("Invalid configuration");this._config={...t},this._hass&&(this.hass=this._hass)}getCardSize(){return 8}getGridOptions(){return{columns:12,min_columns:6}}set hass(t){this._hass=t;let r=tt(t,this._config?.prefix);(r?.prefix!==this._refs?.prefix||r?.trackService!==this._refs?.trackService||r?.stopService!==this._refs?.stopService)&&(this._refs=r);let i=r?rt(t,r):null;i&&this._trackHistory(i),Pt(i,this._snap)||(this._snap=i),this.isConnected&&this._ensureDevices()}get hass(){return this._hass}connectedCallback(){super.connectedCallback(),this._hass&&this._ensureDevices(),this._sound&&this._beepLoop()}disconnectedCallback(){super.disconnectedCallback(),this._unsubscribe?.(),this._unsubscribe=void 0,window.clearTimeout(this._devicesTimer),window.clearTimeout(this._beepTimer),window.clearTimeout(this._pendingTimer),window.clearTimeout(this._leavingTimer)}_trackHistory(t){if(t.target!==this._lastTarget&&(this._lastTarget=t.target,this._history=[],this._lastSmoothedAt=0),t.target!=="none"){let r=re(t.target);this._pending&&r&&Je(r,this._pending)&&this._clearPending(),this._pending||window.clearTimeout(this._pendingTimer)}else this._leaving&&(this._leaving=!1,window.clearTimeout(this._leavingTimer));t.smoothed!==null&&t.smoothedAt!==this._lastSmoothedAt&&(this._lastSmoothedAt=t.smoothedAt,this._history=it(this._history,Date.now(),t.smoothed))}_clearPending(){this._pending=null,window.clearTimeout(this._pendingTimer)}async _ensureDevices(){let t=this._hass;if(!(!t||this._unsubscribe||this._subscribing)){this._subscribing=!0,window.clearTimeout(this._devicesTimer),this._devicesTimer=window.setTimeout(()=>{this._devices===null&&(this._devicesError="Zigbee2MQTT has not sent its device list. Check that MQTT is connected and that you are signed in as an administrator.")},1e4);try{let r=await We(t,i=>{this._devices=i.map(n=>({...n,area:this._areas.get(n.ieee)??""})),this._devicesError="",this._refreshAreas()});this.isConnected?this._unsubscribe=r:r()}catch(r){let i=r instanceof Error?r.message:r?.message??"";this._devicesError=`Could not read the Zigbee2MQTT device list${i?` (${i})`:""}. This card needs the MQTT integration and an administrator account.`}finally{this._subscribing=!1}}}async _refreshAreas(){let t=this._hass;!t||this._areas.size>0||(this._areas=await qe(t),this._areas.size>0&&this._devices&&(this._devices=this._devices.map(r=>({...r,area:this._areas.get(r.ieee)??""}))))}_device(){let t=this._snap?re(this._snap.target):null;if(t)return ve(t,this._devices??[])}async _pick(t){let r=this._hass,i=this._refs;if(!(!r||!i)){if(!i.trackService){this._notice="Home Assistant does not list the finder's track action. Reload the ESPHome integration and try again.";return}this._notice="",this._leaving=!1,window.clearTimeout(this._leavingTimer),this._pending=t,this._history=[],window.clearTimeout(this._pendingTimer),this._pendingTimer=window.setTimeout(()=>{this._pending&&(this._pending=null,this._notice="The finder did not answer. Check that it is powered and on Wi-Fi, then try again.")},pt);try{await r.callService("esphome",i.trackService,Ke(t))}catch(n){this._clearPending(),this._notice=`Could not start the search${n instanceof Error?`: ${n.message}`:""}.`}}}async _stop(){let t=this._hass,r=this._refs;if(!(!t||!r)&&(this._notice="",this._clearPending(),this._leaving=!0,window.clearTimeout(this._leavingTimer),this._leavingTimer=window.setTimeout(()=>{this._leaving=!1},pt),!!r.stopService))try{await t.callService("esphome",r.stopService,{})}catch(i){this._leaving=!1,this._notice=`Could not stop the search${i instanceof Error?`: ${i.message}`:""}.`}}_toggleSound(){if(this._sound=!this._sound,window.clearTimeout(this._beepTimer),!!this._sound){try{this._audio??=new AudioContext,this._audio.resume()}catch{this._audio=void 0}this._beepLoop()}}_beep(t){let r=this._audio;if(r&&r.state==="running"){let i=r.createOscillator(),n=r.createGain();i.frequency.value=440+660*t,n.gain.setValueAtTime(1e-4,r.currentTime),n.gain.exponentialRampToValueAtTime(.2,r.currentTime+.01),n.gain.exponentialRampToValueAtTime(1e-4,r.currentTime+.09),i.connect(n).connect(r.destination),i.start(),i.stop(r.currentTime+.1)}navigator.vibrate?.(40)}render(){let t=this._config?.title??"Zigbee Finder";return p`<ha-card>
      <div class="wrap">${this._body(t)}</div>
    </ha-card>`}_body(t){let r=this._refs,i=this._snap;return!r||!i?this._message(t,"Finder not found",this._config?.prefix?`Home Assistant has no finder named \u201C${this._config.prefix}\u201D. Check the card's prefix setting.`:"Home Assistant has no Zigbee Finder yet. Flash the finder with the ESPHome config from the project page, then adopt it under Settings, Devices & services."):i.online?i.status==="radio error"?this._message(t,"Radio problem","The finder could not start its Zigbee radio. Check that the board is an ESP32-C6 or ESP32-H2 and look at the device log."):!this._leaving&&(i.target!=="none"||this._pending!==null)?this._finderView(i):this._pickerView(t):this._message(t,"Finder is offline","Plug the finder in and wait a few seconds for it to join Wi-Fi. This card will wake up by itself.")}_message(t,r,i){return p`<h2 class="title">${t}</h2>
      <div class="message" role="status">
        <strong>${r}</strong>
        <p>${i}</p>
      </div>`}_notices(){return this._notice?p`<p class="notice" role="alert">${this._notice}</p>`:m}_pickerView(t){let r=this._devices?Xe(this._devices):null,i=r?Ye(r,this._query):[];return p`<div class="head">
        <h2 class="title">${t}</h2>
        <p class="sub">Pick the device you have lost. Battery devices come first because they are the ones that go missing.</p>
      </div>
      ${this._notices()}
      <label class="search">
        ${Z("search")}
        <span class="sr-only">Search devices</span>
        <input
          type="search"
          inputmode="search"
          autocomplete="off"
          enterkeyhint="search"
          placeholder="Search name, room or model"
          .value=${this._query}
          @input=${n=>{this._query=n.target.value}}
        />
      </label>
      ${this._deviceList(r,i)}`}_deviceList(t,r){return t===null?this._devicesError?p`<p class="notice" role="alert">${this._devicesError}</p>`:p`<p class="muted" role="status">Loading your devices from Zigbee2MQTT…</p>`:r.length===0?p`<p class="muted" role="status">${this._query?p`No device matches “${this._query}”.`:"Zigbee2MQTT lists no devices."}</p>`:p`<p class="count" aria-live="polite">${r.length===t.length?`${t.length} devices`:`${r.length} of ${t.length} devices`}</p>
      <ul class="list">
        ${ge(r,i=>i.ieee,i=>p`<li>
            <button class="row" @click=${()=>void this._pick(i)}>
              <span class="row-main">
                <span class="row-name">${i.name}</span>
                <span class="row-sub">${[i.area,i.model||i.description].filter(Boolean).join(" \xB7 ")||S(i.nwk)}</span>
              </span>
              <span class="tag">${i.sleepy?"Battery":i.type==="Router"?"Mains":i.type==="EndDevice"?"End device":i.type}</span>
              ${Z("chevron")}
            </button>
          </li>`)}
      </ul>`}_finderView(t){let r=this._pending??this._device(),i=re(t.target),n=t.status==="hearing"&&t.smoothed!==null,a=n?ie(t.smoothed):0,l=st(a,n),o=n?nt(this._history,Date.now()):null,d=ot({heard:n,lvl:a,trend:o,lastHeardSeconds:t.lastHeard,sleepy:r?.sleepy??!0}),f=r?.name??(i?[i.nwk!==void 0?S(i.nwk):"",i.ieee??""].filter(Boolean).join(" "):"Waiting for the finder"),c=r?[r.area,r.model||r.description].filter(Boolean).join(" \xB7 "):"";return p`<div class="bar">
        <div class="bar-text">
          <p class="eyebrow">Finding</p>
          <h2 class="title">${f}</h2>
          ${c?p`<p class="sub">${c}</p>`:m}
        </div>
        <button class="btn" @click=${()=>void this._stop()}>${Z("back")}<span>Change device</span></button>
      </div>
      ${this._notices()}
      ${this._gauge(l,a,n,t,o)}
      <p class="hint" aria-live="polite">${d}</p>
      <div class="tiles">
        ${this._tile("Last heard",Rt(t.lastHeard))}
        ${this._tile("Messages",t.perMinute===null?"\u2014":`${Math.round(t.perMinute)} per min`)}
        ${this._tile("Latest",t.raw===null?"\u2014":`${t.raw} dBm`)}
      </div>
      <button class="switch" role="switch" aria-checked=${this._sound?"true":"false"} @click=${()=>this._toggleSound()}>
        ${Z("sound")}
        <span class="switch-text">
          <span class="switch-title">Beep and vibrate</span>
          <span class="switch-sub">Faster as you get closer</span>
        </span>
        <span class="track" aria-hidden="true"><span class="knob"></span></span>
      </button>
      ${this._nearby(t,i)}`}_tile(t,r){return p`<div class="tile"><span class="tile-label">${t}</span><span class="tile-value">${r}</span></div>`}_gauge(t,r,i,n,a){let l=`${(ut*r).toFixed(1)} ${ut.toFixed(1)}`,o=a==="warmer"?"up":a==="colder"?"down":"steady",d=a==="warmer"?"Warmer":a==="colder"?"Colder":"Steady",f=i&&n.smoothed!==null?`${Math.round(n.smoothed)} dBm`:"No signal yet";return p`<div
      class=${Fe({gauge:!0,[t]:!0,idle:!i})}
      role="meter"
      aria-label="Signal strength"
      aria-valuemin="0"
      aria-valuemax="100"
      aria-valuenow=${Math.round(r*100)}
      aria-valuetext=${`${be[t]}, ${f}`}
    >
      <svg viewBox="0 0 240 140" aria-hidden="true">
        <defs>
          <linearGradient id="zf-grad" gradientUnits="userSpaceOnUse" x1="24" y1="0" x2="216" y2="0">
            <stop offset="0" stop-color="var(--zf-cold)" />
            <stop offset="0.3" stop-color="var(--zf-cool)" />
            <stop offset="0.55" stop-color="var(--zf-warm)" />
            <stop offset="0.78" stop-color="var(--zf-hot)" />
            <stop offset="1" stop-color="var(--zf-close)" />
          </linearGradient>
        </defs>
        <path class="arc-track" d=${ht} />
        <path class="arc-fill" d=${ht} stroke="url(#zf-grad)" stroke-dasharray=${l} />
        <g class="knob-turn" style=${`transform: rotate(${(r*180).toFixed(1)}deg)`}>
          <circle class="gauge-knob" cx="24" cy="120" r="12" />
        </g>
      </svg>
      <div class="gauge-text">
        <span class="band" role="status"><span class="dot" aria-hidden="true"></span>${be[t]}</span>
        <span class="reading">${f}</span>
        ${i&&a?p`<span class="trend">${Z(o)}${d}</span>`:m}
      </div>
    </div>`}_nearby(t,r){let i=this._devices??[],n=Qe(t.nearby).filter(a=>!(r&&(a.nwk!==void 0&&a.nwk===r.nwk||a.ieee!==void 0&&a.ieee===r.ieee)));return p`<section class="nearby" aria-label="Near you now">
      <h3>Near you now</h3>
      ${n.length===0?p`<p class="muted">Nothing else heard in the last minute.</p>`:p`<ul class="list">
            ${ge(n,a=>a.ieee??S(a.nwk??0),a=>this._nearbyRow(a,ve(a,i)))}
          </ul>`}
    </section>`}_nearbyRow(t,r){let i=Math.round(ie(t.rssi)*100),n=r?.name??"Unknown device",a=t.nwk!==void 0?S(t.nwk):t.ieee??"",l=p`<span class="row-main">
        <span class="row-name">${n}</span>
        ${r?.area?p`<span class="row-sub">${r.area}</span>`:r?m:p`<span class="row-sub">${a}</span>`}
      </span>
      <span class="meter" aria-hidden="true"><span class="meter-fill" style=${`width:${i}%`}></span></span>
      <span class="dbm">${t.rssi} dBm</span>`;return r&&r.type!=="Coordinator"?p`<li>
        <button class="row" aria-label=${`${n}, ${t.rssi} dBm. Find this one instead`} @click=${()=>void this._pick(r)}>${l}</button>
      </li>`:p`<li><div class="row static">${l}</div></li>`}};D.properties={_config:{state:!0},_refs:{state:!0},_snap:{state:!0},_devices:{state:!0},_devicesError:{state:!0},_query:{state:!0},_pending:{state:!0},_leaving:{state:!0},_notice:{state:!0},_sound:{state:!0}},D.styles=dt;customElements.get("zigbee-finder-card")||customElements.define("zigbee-finder-card",D);window.customCards=window.customCards||[];window.customCards.push({type:"zigbee-finder-card",name:"Zigbee Finder",description:"Pick any Zigbee2MQTT device and find it by walking around with the Zigbee Finder.",preview:!0});
