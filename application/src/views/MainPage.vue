<template>
  <div id="mapContainer">
    <div class="sections">
      <div id="map"></div>
      <div id="menu_wrap" class="mapInfo bg_white" v-if="searched">
        <ul id="placesList"></ul>
        <div id="pagination"></div>
      </div>
    </div>
    <div class="btn-container">
      <form @submit.prevent="searchPlaces">
        <div class="inputdiv">
          <input
            type="text"
            id="keyword"
            autocomplete="off"
            placeholder="검색하고 싶은 지역 이름을 입력해주세요.(기본 현위치)"
          />
        </div>
        <button type="button" @click="getCurrentPosBtn">
          내 위치 확인하기
        </button>
        <button type="submit" id="needMargin">합주실 검색하기</button>
      </form>
    </div>
  </div>
</template>

<script>
import { getSearchResults } from '@/api/search';
export default {
  data() {
    return {
      map: null,
      markers: [],
      searched: false,
      // 장소 검색 객체를 생성합니다
      ps: null,
      // 검색 결과 목록이나 마커를 클릭했을 때 장소명을 표출할 인포윈도우를 생성합니다
      infowindow: null,
      searchQuery: '',
      matchingLink: '',
    };
  },
  mounted() {
    if (window.kakao && window.kakao.maps) {
      this.initMap();
    } else {
      const script = document.createElement('script');
      /* global kakao */
      script.onload = () => kakao.maps.load(this.initMap);
      script.src = `http://dapi.kakao.com/v2/maps/sdk.js?autoload=false&appkey=${process.env.VUE_APP_KAKAOMAP_KEY}&libraries=services`;
      document.head.appendChild(script);
    }
  },
  methods: {
    initMap() {
      //var markers = [];
      var mapContainer = document.getElementById('map'), // 지도를 표시할 div
        mapOption = {
          center: new kakao.maps.LatLng(37.566826, 126.9786567), // 지도의 중심좌표
          level: 3, // 지도의 확대 레벨
        };

      this.map = new kakao.maps.Map(mapContainer, mapOption); //지도 생성
      this.initCurrentPos();
    },
    initCurrentPos() {
      if (navigator.geolocation) {
        // GeoLocation을 이용해서 접속 위치를 얻어옵니다
        navigator.geolocation.getCurrentPosition(position => {
          var lat = position.coords.latitude, // 위도
            lon = position.coords.longitude; // 경도

          var locPosition = new kakao.maps.LatLng(lat, lon), // 마커가 표시될 위치를 geolocation으로 얻어온 좌표로 생성합니다
            message = '<div style="padding:5px;">여기에 계신가요?!</div>'; // 인포윈도우에 표시될 내용입니다

          // 마커와 인포윈도우를 표시합니다
          this.displayMarker(locPosition, message);
        });
      } else {
        // HTML5의 GeoLocation을 사용할 수 없을때 마커 표시 위치와 인포윈도우 내용을 설정합니다

        var locPosition = new kakao.maps.LatLng(33.450701, 126.570667),
          message = 'geolocation을 사용할수 없어요..';
        this.removeMarker();
        this.displayMarker(locPosition, message);
      }
    },
    getCurrentPosBtn() {
      navigator.geolocation.getCurrentPosition(
        pos => {
          // 현재 위치 받아오기
          this.currentPos = new kakao.maps.LatLng(
            pos.coords.latitude,
            pos.coords.longitude,
          );

          // 지도 이동(기존 위치와 가깝다면 부드럽게 이동)
          this.map.panTo(this.currentPos);

          // 마커 생성
          var marker = new kakao.maps.Marker({
            position: this.currentPos,
          });

          // 기존에 마커가 있다면 제거
          marker.setMap(null);
          marker.setMap(this.map);
        },
        () => alert('위치 정보를 가져오는데 실패했습니다'),
      );
    },
    displayMarker(locPosition, message) {
      var marker = new kakao.maps.Marker({
        map: this.map,
        position: locPosition,
      });

      var iwContent = message, // 인포윈도우에 표시할 내용
        iwRemoveable = true;

      // 인포윈도우를 생성합니다
      var infowindow = new kakao.maps.InfoWindow({
        content: iwContent,
        removable: iwRemoveable,
      });

      // 인포윈도우를 마커위에 표시합니다
      infowindow.open(this.map, marker);

      // 지도 중심좌표를 접속위치로 변경합니다
      this.map.setCenter(locPosition);
    },
    async searchReservation() {
      var useLink = '';
      const { data } = await getSearchResults(
        this.searchQuery + ' 네이버 예약',
      );
      for (var i = 0; i < data.items.length; i++) {
        if (
          data.items[i].link.substring(0, 25) === 'https://booking.naver.com' &&
          useLink == ''
        ) {
          useLink = data.items[i].link;
        }
      }
      if (useLink == '') {
        useLink =
          'https://search.naver.com/search.naver?query=' +
          this.searchQuery +
          '+네이버예약';
      }
      console.log(useLink);
      this.matchingLink = useLink;
    },
    initPsInfwin() {
      this.ps = new kakao.maps.services.Places();
      this.infowindow = new kakao.maps.InfoWindow({ zIndex: 1 });
      this.searched = true;
    },
    searchPlaces() {
      this.initPsInfwin();
      var keyword = document.getElementById('keyword').value + ' 합주실';

      if (!keyword.replace(/^\s+|\s+$/g, '')) {
        alert('키워드를 입력해주세요!');
        return false;
      }

      // 장소검색 객체를 통해 키워드로 장소검색을 요청합니다
      this.ps.keywordSearch(keyword, this.placesSearchCB);
    },
    // 장소검색이 완료됐을 때 호출되는 콜백함수 입니다
    async placesSearchCB(data, status, pagination) {
      if (status === kakao.maps.services.Status.OK) {
        // 정상적으로 검색이 완료됐으면
        // 검색 목록과 마커를 표출합니다
        await this.displayPlaces(data);

        // 페이지 번호를 표출합니다
        this.displayPagination(pagination);
      } else if (status === kakao.maps.services.Status.ZERO_RESULT) {
        this.searched = false;
        alert('검색 결과가 존재하지 않습니다.');
        return;
      } else if (status === kakao.maps.services.Status.ERROR) {
        this.searched = false;
        alert('검색 결과 중 오류가 발생했습니다.');
        return;
      }
    },
    // 검색 결과 목록과 마커를 표출하는 함수입니다
    async displayPlaces(places) {
      var listEl = document.getElementById('placesList'),
        menuEl = document.getElementById('menu_wrap'),
        fragment = document.createDocumentFragment(),
        bounds = new kakao.maps.LatLngBounds();
      //listStr = '';

      // 검색 결과 목록에 추가된 항목들을 제거합니다
      this.removeAllChildNods(listEl);

      // 지도에 표시되고 있는 마커를 제거합니다
      this.removeMarker();

      for (var i = 0; i < places.length; i++) {
        // 마커를 생성하고 지도에 표시합니다
        var placePosition = new kakao.maps.LatLng(places[i].y, places[i].x),
          marker = this.addMarker(placePosition, i),
          itemEl = await this.getListItem(i, places[i]); // 검색 결과 항목 Element를 생성합니다

        // 검색된 장소 위치를 기준으로 지도 범위를 재설정하기위해
        // LatLngBounds 객체에 좌표를 추가합니다
        bounds.extend(placePosition);

        // 마커와 검색결과 항목에 mouseover 했을때
        // 해당 장소에 인포윈도우에 장소명을 표시합니다
        // mouseout 했을 때는 인포윈도우를 닫습니다
        ((marker, title) => {
          kakao.maps.event.addListener(marker, 'mouseover', () => {
            this.displayInfowindow(marker, title);
          });

          kakao.maps.event.addListener(marker, 'mouseout', () => {
            this.infowindow.close();
          });

          itemEl.onmouseover = () => {
            this.displayInfowindow(marker, title);
          };

          itemEl.onmouseout = () => {
            this.infowindow.close();
          };
        })(marker, places[i].place_name);

        fragment.appendChild(itemEl);
      }

      // 검색결과 항목들을 검색결과 목록 Element에 추가합니다
      listEl.appendChild(fragment);
      menuEl.scrollTop = 0;

      // 검색된 장소 위치를 기준으로 지도 범위를 재설정합니다
      this.map.setBounds(bounds);
    },
    // 검색결과 목록 하단에 페이지번호를 표시는 함수입니다
    displayPagination(pagination) {
      var paginationEl = document.getElementById('pagination'),
        fragment = document.createDocumentFragment(),
        i;

      // 기존에 추가된 페이지번호를 삭제합니다
      while (paginationEl.hasChildNodes()) {
        paginationEl.removeChild(paginationEl.lastChild);
      }

      for (i = 1; i <= pagination.last; i++) {
        var el = document.createElement('a');
        el.href = '#';
        el.innerHTML = i;

        if (i === pagination.current) {
          el.className = 'on';
        } else {
          el.onclick = (function (i) {
            return function () {
              pagination.gotoPage(i);
            };
          })(i);
        }

        fragment.appendChild(el);
      }
      paginationEl.appendChild(fragment);
    },
    // 검색결과 목록의 자식 Element를 제거하는 함수입니다
    removeAllChildNods(el) {
      while (el.hasChildNodes()) {
        el.removeChild(el.lastChild);
      }
    },
    // 지도 위에 표시되고 있는 마커를 모두 제거합니다
    removeMarker() {
      for (var i = 0; i < this.markers.length; i++) {
        this.markers[i].setMap(null);
      }
      this.markers = [];
    },
    // 마커를 생성하고 지도 위에 마커를 표시하는 함수입니다
    addMarker(position, idx) {
      var imageSrc =
          'https://t1.daumcdn.net/localimg/localimages/07/mapapidoc/marker_number_blue.png', // 마커 이미지 url, 스프라이트 이미지를 씁니다
        imageSize = new kakao.maps.Size(36, 37), // 마커 이미지의 크기
        imgOptions = {
          spriteSize: new kakao.maps.Size(36, 691), // 스프라이트 이미지의 크기
          spriteOrigin: new kakao.maps.Point(0, idx * 46 + 10), // 스프라이트 이미지 중 사용할 영역의 좌상단 좌표
          offset: new kakao.maps.Point(13, 37), // 마커 좌표에 일치시킬 이미지 내에서의 좌표
        },
        markerImage = new kakao.maps.MarkerImage(
          imageSrc,
          imageSize,
          imgOptions,
        ),
        marker = new kakao.maps.Marker({
          position: position, // 마커의 위치
          image: markerImage,
        });

      marker.setMap(this.map); // 지도 위에 마커를 표출합니다
      this.markers.push(marker); // 배열에 생성된 마커를 추가합니다

      return marker;
    },
    // 검색결과 항목을 Element로 반환하는 함수입니다
    async getListItem(index, places) {
      var el = document.createElement('li'),
        itemStr =
          '<span class="markerbg marker_' +
          (index + 1) +
          '"></span>' +
          '<div class="info">' +
          '   <h5>' +
          places.place_name +
          '</h5>';
      if (places.road_address_name) {
        itemStr +=
          '    <span>' +
          places.road_address_name +
          '</span>' +
          '   <span class="jibun gray">' +
          places.address_name +
          '</span>';
      } else {
        itemStr += '    <span>' + places.address_name + '</span>';
      }

      itemStr += '  <span class="tel">' + places.phone + '</span>' + '</div>';

      el.innerHTML = itemStr;
      el.className = 'item';

      this.searchQuery = places.place_name;
      await this.searchReservation();
      el.setAttribute(
        'onclick',
        `window.open("${this.matchingLink}", "_blank")`,
      );

      return el;
    },
    // 인포윈도우에 장소명을 표시합니다
    displayInfowindow(marker, title) {
      var content = '<div style="padding:5px;z-index:1;">' + title + '</div>';

      this.infowindow.setContent(content);
      this.infowindow.open(this.map, marker);
    },
  },
};
</script>

<style></style>
