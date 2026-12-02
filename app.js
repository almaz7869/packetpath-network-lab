(() => {
  const steps = [
    {icon:'▣', title:'The message becomes a packet.', description:(source,destination,protocol)=>`Your app creates data. ${protocol} organizes it, then IP labels it with a source and destination so routers know where it belongs.`, kicker:'HOP 01 · YOUR DEVICE'},
    {icon:'⌁', title:'Your router picks the next hop.', description:(source,destination)=>`${destination} is outside your local network, so your device sends the frame to its default gateway. The router may use NAT to translate private source address ${source} to its public address.`, kicker:'HOP 02 · HOME ROUTER'},
    {icon:'⌘', title:'Your ISP routes it onward.', description:()=>`The router forwards the packet to your internet provider. The local Wi-Fi or Ethernet frame is replaced at each link, while the IP packet continues toward the destination.`, kicker:'HOP 03 · ISP EDGE'},
    {icon:'✳', title:'Routers find a way across networks.', description:()=>`Internet routers check the destination IP prefix and forward the packet to another network. BGP helps networks exchange reachability; congestion and policy can change the route.`, kicker:'HOP 04 · INTERNET TRANSIT'},
    {icon:'▤', title:'The destination network delivers it.', description:(source,destination,protocol)=>`The destination network forwards the packet to ${destination}. Its host can process the ${protocol} data and send a reply; that reply may take a different route back.`, kicker:'HOP 05 · DESTINATION SERVER'}
  ];
  const nodes = [...document.querySelectorAll('.route-node')];
  let currentStep = 0;
  let timer = null;
  let route = {source:'192.168.1.42', destination:'8.8.8.8', protocol:'TCP'};

  function validIPv4(value) {
    const octets = value.trim().split('.');
    if (octets.length !== 4 || octets.some((part) => !/^\d{1,3}$/.test(part))) return false;
    return octets.every((part) => Number(part) >= 0 && Number(part) <= 255);
  }

  function toIPv4Number(value) {
    return value.split('.').reduce((number, part) => number * 256n + BigInt(part), 0n);
  }

  function fromIPv4Number(value) {
    return [24n,16n,8n,0n].map((shift) => String((value >> shift) & 255n)).join('.');
  }

  function updateRoute(step) {
    currentStep = Math.max(0, Math.min(steps.length - 1, step));
    const item = steps[currentStep];
    document.querySelector('#step-icon').textContent = item.icon;
    document.querySelector('#step-kicker').textContent = item.kicker;
    document.querySelector('#step-title').textContent = item.title;
    document.querySelector('#step-description').textContent = item.description(route.source, route.destination, route.protocol);
    document.querySelector('#source-pill').textContent = `SRC ${route.source}`;
    document.querySelector('#dest-pill').textContent = `DST ${route.destination}`;
    document.querySelector('#route-counter').innerHTML = `STEP 0${currentStep + 1} <span>/ 05</span>`;
    document.querySelector('#track-fill').style.width = `${currentStep * 25}%`;
    nodes.forEach((node,index) => {
      node.classList.toggle('current',index === currentStep);
      node.classList.toggle('done',index < currentStep);
      if (index === currentStep) node.setAttribute('aria-current','step'); else node.removeAttribute('aria-current');
      if (index === 0) node.querySelector('.node-sub').textContent = route.source;
      if (index === 4) node.querySelector('.node-sub').textContent = route.destination;
    });
    document.querySelector('#source-network').textContent = `${route.source.split('.').slice(0,3).join('.')}.0/24`;
    document.querySelector('#prev-step').disabled = currentStep === 0;
    document.querySelector('#next-step').disabled = currentStep === steps.length - 1;
    document.querySelector('#play-route').innerHTML = currentStep === steps.length - 1 ? '<span>Replay journey</span><b>↺</b>' : '<span>Play journey</span><b>▶</b>';
  }

  document.querySelector('#route-form').addEventListener('submit',(event) => {
    event.preventDefault();
    const source = document.querySelector('#source-ip').value.trim();
    const destination = document.querySelector('#destination-ip').value.trim();
    const error = document.querySelector('#route-error');
    if (!validIPv4(source) || !validIPv4(destination)) {
      error.textContent = 'Enter a valid IPv4 address in all four fields (for example, 192.168.1.42).';
      return;
    }
    error.textContent = '';
    route = {source,destination,protocol:document.querySelector('#protocol').value};
    stopPlayback();
    updateRoute(0);
  });

  function stopPlayback() {
    if (timer) clearInterval(timer);
    timer = null;
    const button = document.querySelector('#play-route');
    button.innerHTML = '<span>Play journey</span><b>▶</b>';
    button.classList.remove('playing');
  }

  document.querySelector('#prev-step').addEventListener('click',() => { stopPlayback(); updateRoute(currentStep-1); });
  document.querySelector('#next-step').addEventListener('click',() => { stopPlayback(); updateRoute(currentStep+1); });
  nodes.forEach((node) => node.addEventListener('click',() => { stopPlayback(); updateRoute(Number(node.dataset.step)); }));
  document.querySelector('#play-route').addEventListener('click',() => {
    if (timer) { stopPlayback(); return; }
    if (currentStep === steps.length-1) updateRoute(0);
    const button = document.querySelector('#play-route');
    button.innerHTML = '<span>Pause journey</span><b>Ⅱ</b>';
    button.classList.add('playing');
    timer = setInterval(() => {
      if (currentStep >= steps.length-1) { stopPlayback(); return; }
      updateRoute(currentStep+1);
    },1500);
  });

  const range = document.querySelector('#prefix-range');
  const ipField = document.querySelector('#subnet-ip');
  let lastSubnetResults = '';

  function calculateSubnet(event) {
    if (event) event.preventDefault();
    const address = ipField.value.trim();
    const prefix = Number(range.value);
    const error = document.querySelector('#subnet-error');
    if (!validIPv4(address)) {
      error.textContent = 'Enter a valid IPv4 address, such as 192.168.1.42.';
      return;
    }
    error.textContent = '';
    document.querySelector('#prefix-number').textContent = `/${prefix}`;
    const allBits = 0xffffffffn;
    const mask = prefix === 0 ? 0n : (allBits << BigInt(32-prefix)) & allBits;
    const ip = toIPv4Number(address);
    const network = ip & mask;
    const broadcast = network | (allBits ^ mask);
    const hostCount = 1n << BigInt(32-prefix);
    const usable = prefix === 32 ? 1n : prefix === 31 ? 2n : hostCount - 2n;
    const firstHost = prefix >= 31 ? network : network + 1n;
    const lastHost = prefix >= 31 ? broadcast : broadcast - 1n;
    const maskText = fromIPv4Number(mask);
    const broadcastText = prefix >= 31 ? 'N/A for /31 and /32' : fromIPv4Number(broadcast);
    const hostRange = prefix === 32 ? `${fromIPv4Number(network)} (single host)` : prefix === 31 ? `${fromIPv4Number(firstHost)} — ${fromIPv4Number(lastHost)} (point-to-point)` : `${fromIPv4Number(firstHost)} — ${fromIPv4Number(lastHost)}`;
    document.querySelector('#network-address').textContent = fromIPv4Number(network);
    document.querySelector('#subnet-mask').textContent = maskText;
    document.querySelector('#mask-binary').textContent = `/${prefix} · ${prefix} network bits`;
    document.querySelector('#broadcast-address').textContent = broadcastText;
    document.querySelector('#usable-hosts').textContent = usable.toLocaleString('en-US');
    document.querySelector('#host-range').textContent = hostRange;
    lastSubnetResults = `IPv4 address: ${address}/${prefix}\nNetwork: ${fromIPv4Number(network)}/${prefix}\nSubnet mask: ${maskText}\nBroadcast: ${broadcastText}\nUsable hosts: ${usable}\nHost range: ${hostRange}`;
  }

  range.addEventListener('input',() => { document.querySelector('#prefix-number').textContent = `/${range.value}`; calculateSubnet(); });
  ipField.addEventListener('input',calculateSubnet);
  document.querySelector('#subnet-form').addEventListener('submit',calculateSubnet);
  document.querySelector('#copy-results').addEventListener('click',async() => {
    if (!lastSubnetResults) calculateSubnet();
    if (!lastSubnetResults) return;
    try {
      await navigator.clipboard.writeText(lastSubnetResults);
      showToast('Subnet results copied.');
    } catch {
      showToast('Clipboard access is unavailable in this browser.');
    }
  });

  function showToast(message) {
    const toast = document.querySelector('#toast');
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(showToast.timeout);
    showToast.timeout = setTimeout(() => toast.classList.remove('show'),2100);
  }

  const journeyTab = document.querySelector('#journey-tab');
  const subnetTab = document.querySelector('#subnet-tab');
  function selectTab(tab) {
    const journey = tab === journeyTab;
    journeyTab.classList.toggle('active',journey);
    subnetTab.classList.toggle('active',!journey);
    journeyTab.setAttribute('aria-selected',String(journey));
    subnetTab.setAttribute('aria-selected',String(!journey));
    document.querySelector('#journey-panel').hidden = !journey;
    document.querySelector('#subnet-panel').hidden = journey;
    document.querySelector('#journey-panel').classList.toggle('hidden',!journey);
    document.querySelector('#subnet-panel').classList.toggle('hidden',journey);
    if (!journey) calculateSubnet();
  }
  journeyTab.addEventListener('click',() => selectTab(journeyTab));
  subnetTab.addEventListener('click',() => selectTab(subnetTab));
  [journeyTab,subnetTab].forEach((tab) => tab.addEventListener('keydown',(event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      const next = tab === journeyTab ? subnetTab : journeyTab;
      selectTab(next);
      next.focus();
    }
  }));

  calculateSubnet();
  updateRoute(0);
})();
