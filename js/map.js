const ICON_BASE_URL = 'https://bootselector.github.io/icon/';
const POINT_ICONS = {
  SE: `${ICON_BASE_URL}se.png`,
  S: `${ICON_BASE_URL}s.png`,
  E: `${ICON_BASE_URL}e.png`,
  B: `${ICON_BASE_URL}b.png`,
};
const MOUNTAIN_ICON = `${ICON_BASE_URL}banner.png`;

const POINT_LABELS = {
  SE: '開始・終了',
  S: '開始',
  E: '終了',
  B: '泊',
};

function HomeControl(controlDiv, map) {
  controlDiv.style.padding = '5px';

  const controlUI = document.createElement('div');
  controlUI.style.backgroundColor = 'white';
  controlUI.style.borderStyle = 'solid';
  controlUI.style.borderWidth = '2px';
  controlUI.style.cursor = 'pointer';
  controlUI.style.textAlign = 'center';
  controlUI.title = 'Homeに戻る';
  controlDiv.appendChild(controlUI);

  const controlText = document.createElement('div');
  controlText.style.fontFamily = 'Arial,sans-serif';
  controlText.style.color = 'blue';
  controlText.style.fontSize = '12px';
  controlText.style.paddingLeft = '4px';
  controlText.style.paddingRight = '4px';
  controlText.innerHTML = '<b>Home</b>';
  controlUI.appendChild(controlText);

  controlUI.addEventListener('click', function () {
    location.href = 'index.html';
  });
}

function SpaceControl(controlDiv, map) {
  controlDiv.style.padding = '9px';
  const controlUI = document.createElement('div');
  controlDiv.appendChild(controlUI);
}

function position(x, y) {
  this.x = x;
  this.y = y;
}

function getMarkerPosition() {
  let n = 0;
  const markerPosition = [];
  const params = location.search.substring(1).split('&');

  for (let i = 0; i < params.length; i++) {
    const val = params[i].match(/^pos[0-9]+=([0-9\.-]+),([0-9\.-]+)$/);
    if (val != null) {
      markerPosition[n] = new position(parseFloat(val[1]), parseFloat(val[2]));
      n++;
    }
  }

  return markerPosition;
}

function getCenterPosition() {
  let pos = null;
  const params = location.search.substring(1).split('&');

  for (let i = 0; i < params.length; i++) {
    const val = params[i].match(/^pos=([0-9\.-]+),([0-9\.-]+)$/);
    if (val != null) {
      pos = new position(parseFloat(val[1]), parseFloat(val[2]));
    }
  }

  return pos;
}

function getZoom() {
  const params = location.search.substring(1).split('&');
  let zoom = 0;

  for (let i = 0; i < params.length; i++) {
    const val = params[i].match(/^zoom=([0-9]+)$/);
    if (val != null) {
      zoom = parseInt(val[1], 10);
      break;
    }
  }

  return zoom;
}

function getPath() {
  const params = location.search.substring(1).split('&');
  let path = '';

  for (let i = 0; i < params.length; i++) {
    const val = params[i].match(/^path=([a-zA-Z0-9_]+)$/);
    if (val != null) {
      path = val[1];
      break;
    }
  }

  return path;
}

function initialize() {
  const pathValue = getPath();

  // マップ中央値取得（元のロジックを維持）
  const pos = getMarkerPosition();
  const centerPosition = getCenterPosition();
  let x = 0;
  let y = 0;
  if (centerPosition != null) {
    y = centerPosition.x;
    x = centerPosition.y;
  } else if (pos.length !== 0) {
    let maxx = -Infinity;
    let maxy = -Infinity;
    let minx = Infinity;
    let miny = Infinity;
    for (let i = 0; i < pos.length; i++) {
      maxx = Math.max(maxx, pos[i].x);
      maxy = Math.max(maxy, pos[i].y);
      minx = Math.min(minx, pos[i].x);
      miny = Math.min(miny, pos[i].y);
    }
    x = (maxx + minx) / 2;
    y = (maxy + miny) / 2;
  } else {
    x = 35.454082;
    y = 139.163215;
  }

  // ズーム値取得
  let zoomValue = getZoom();
  if (zoomValue === 0) {
    zoomValue = pathValue === '' ? 12 : 13;
  }

  // 地図作成
  const middle = new google.maps.LatLng(x, y);
  const mapOptions = {
    zoom: zoomValue,
    center: middle,
    mapTypeId: google.maps.MapTypeId.TERRAIN,
    mapTypeControlOptions: {
      position: google.maps.ControlPosition.RIGHT_TOP,
    },
  };
  const map = new google.maps.Map(document.getElementById('map_canvas'), mapOptions);

  // Homeリンク
  const homeControlDiv = document.createElement('div');
  new HomeControl(homeControlDiv, map);
  homeControlDiv.index = 1;
  map.controls[google.maps.ControlPosition.BOTTOM_LEFT].push(homeControlDiv);

  // 広告用スペース
  const spaceControlDiv = document.createElement('div');
  new SpaceControl(spaceControlDiv, map);
  spaceControlDiv.index = 2;
  map.controls[google.maps.ControlPosition.TOP_RIGHT].push(spaceControlDiv);

  // 点滅マーカー
  const blinkIcon = {
    url: 'icon/blink.gif',
    scaledSize: new google.maps.Size(32, 32),
    anchor: new google.maps.Point(16, 16),
  };
  for (let i = 0; i < pos.length; i++) {
    new google.maps.Marker({
      position: new google.maps.LatLng(pos[i].x, pos[i].y),
      map: map,
      icon: blinkIcon,
      clickable: false,
      optimized: false,
    });
  }

  // GeoJSON スタイル設定（ルート線・ポイントアイコン）
  map.data.setStyle((feature) => {
    const geomType = feature.getGeometry().getType();
    const name = feature.getProperty('name') || '';
    const desc = feature.getProperty('description') || '';

    if (geomType === 'LineString') {
      return {
        strokeColor: '#FF0000',
        strokeOpacity: 0.45,
        strokeWeight: 3,
      };
    }

    if (geomType === 'Point') {
      const iconUrl = POINT_ICONS[name] || (desc !== '' ? MOUNTAIN_ICON : null);
      return iconUrl ? { icon: { url: iconUrl } } : {};
    }

    return {};
  });

  // パス（ルートGeoJSON）読み込み
  if (pathValue !== '') {
    map.data.loadGeoJson(`geojson/${pathValue}.geojson`);
  }

  // 山アイコン（mountain.geojson）読み込み
  map.data.loadGeoJson('geojson/mountain.geojson');

  // クリック時の InfoWindow 表示
  const infoWindow = new google.maps.InfoWindow();
  map.data.addListener('click', (event) => {
    const geomType = event.feature.getGeometry().getType();
    const name = event.feature.getProperty('name') || '';
    const rawDesc = event.feature.getProperty('description') || '';
    const descr = rawDesc.replace(/ target="_blank"/gi, '');

    if (geomType === 'Point' && POINT_LABELS[name]) {
      infoWindow.setContent(POINT_LABELS[name]);
      infoWindow.setPosition(event.latLng);
      infoWindow.open(map);
      return;
    }

    if (name || descr) {
      const dom =
        '<div style="font-family: Arial, sans-serif; font-size: small">' +
        '<div style="font-weight: bold; font-size: medium; margin-bottom: 0em">' +
        name +
        '</div>' +
        '<div>' +
        descr +
        '</div>' +
        '</div>';
      infoWindow.setContent(dom);
      infoWindow.setPosition(event.latLng);
      infoWindow.open(map);
    }
  });
}

window.addEventListener('load', initialize);