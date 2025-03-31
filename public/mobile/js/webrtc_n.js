var rhour, rminute, rsecond, timer_record;
var devices = {};
var getUserMedia =
	navigator.getUserMedia ||
	navigator.webkitGetUserMedia ||
	navigator.mozGetUserMedia;
//创建会议
function createMeeting(obj) {
	// getMedia();
	localStorage.nickName = obj.nickName;
	localStorage.roomId = obj.roomId;
	localStorage.username = obj.username;
	localStorage.password = obj.password;
	localStorage.confpwd = obj.confPwd;
	var mediaType = obj.mediaType;
	var nickName = obj.nickName;
	var roomId = obj.roomId;
	var username = obj.username;
	var appKey = obj.appKey;
	var password = localStorage.password;
	var confpwd = localStorage.confpwd;
	var url = obj.url;
	console.log(obj);
	deviceEventListener();
	var timestamp1 = new Date().getTime();
	console.log(timestamp1);
	try {
		_jc = new WebRTC(
			{
				id: username,
				url: url,
				//'__TEST_INSTANCE__':'test1',
				__HTTP_RETRY__: 30,
				__HTTP_INTERVAL__: 500,
				confProps: {
					roomId: roomId,
					regionId: '0',
					appKey: appKey,
					accountName: username,
					nickName: nickName,
					mediaType: mediaType,
					password: password,
					mtcConfPasswordKey: confpwd,
					mtcConfQualityGradeKey: 1,
					mtcConfSecurityKey: 0,
					mtcConfCompositeModeKey: 5,
					mtcConfStateKey: 3,
					mtcConfRoleKey: 4,
					mtcConfCapacityKey: 4,
				},
			},
			trace,
		);
		sd = 0;
	} catch (error) {
		$('#error_msg').css('display', 'block');
		//$('#connect').attr("disabled",false);
		//console.log(error.name + ': ' + error.message + (error.number || ""));
		trace(error.name + ': ' + error.message + (error.number || ''));
		return;
	}

	_jc.onerror = fGetError;

	// _jc.onerror = function (error) {
	//     //console.log(error.name + ': ' + error.message + (error.number || ""));
	//     trace(error.name + ': ' + error.message + (error.number || ""));
	//     disconnect();
	// 	//$('#error_msg').css("display",'block');
	//     $(".wait").stop().hide();
	//     $(".sure").stop().show();
	//     onError(error);
	// };
	_jc.onopen = function (id, config) {
		var timestamp2 = new Date().getTime();
		console.log(timestamp2);
		localStorage.username = id;
		if (config) {
			console.log(config.instanceId);
			localStorage.toid = config.instanceId;
			localStorage.confNum = config.confNum;
			localStorage.stun = config.iceServers[0].url;
			localStorage.stunid = config.iceServers[0].username;
			localStorage.stunpwd = config.iceServers[0].credential;
			_jc.send('@' + config.instanceId + 'subscribe 0x1f');
		}
		onOpen();
	};
	_jc.onmessage = onmsg;
	_jc.onclose = disconnect;
	_jc.oncall = function (peer) {
		localStorage.toid = peer;
		console.log(peer);
	};
	_jc.onhangup = hangupMeeting;
	_jc.onremovestream = function (id, type) {
		console.log(type);
		if (type == 'localshare') {
			onRemoveStreamLocalShare(id);
		} else if (type == 'localvideo') {
			onRemoveStreamLocalVideo(id);
		} else {
			onRemoveStream(id);
		}
	};
	_jc.onremovetrack = function (track, type, stream) {
		if (type == 'localshare') {
			onRemoveStreamLocalShare(id);
		} else if (type == 'localvideo') {
			onRemoveStreamLocalShare(id);
		} else if (stream.getTracks().length == 0) {
			// var id = $(stream.id);
			var id = stream.id;
			onRemoveStream(id);
		}
	};
	_jc.onaddstream = function (stream, type) {
		if (type == 'localshare') {
			onAddStreamLocalShareStream(stream);
		} else if (type == 'localvideo') {
			onAddStreamLocalVideoStream(stream);
		} else if (
			type == 'peervideo' ||
			type == 'peeraudio' ||
			type == 'peershare'
		) {
			console.log(stream);
			var id = stream.id,
				view;
			if (type != 'peeraudio') {
				view = document.createElement('video');
				console.log(view);
				view.addEventListener('loadedmetadata', function () {
					localStorage.videoHeight = this.videoHeight;
					console.log(
						id +
							' remote ' +
							this.videoWidth +
							'x' +
							this.videoHeight,
					);
				});
			} else {
				view = document.createElement('audio');
			}
			view.id = id;
			view.srcObject = stream;
			view.autoplay = true;
			view.playsInline = true;
			onAddStreamPeerMediaStream(id, view);
		}
	};
	_jc.onaddtrack = function (track, type, stream) {
		if (type == 'localshare') onAddStreamLocalShareStream(stream);
		else if (type == 'localvideo') {
			onAddStreamLocalVideoStream(stream);
		} else if (
			type == 'peervideo' ||
			type == 'peeraudio' ||
			type == 'peershare'
		) {
			console.log('add view', stream.id);
			var view = $('#' + stream.id);
			if (type == 'peeraudio') {
				if (view) return;
			}
			view = document.createElement('video');
			view.addEventListener('loadedmetadata', function () {
				localStorage.videoHeight = this.videoHeight;
				//trace(this.id + " remote " + this.videoWidth + "x" + this.videoHeight);
			});

			view.id = stream.id;
			view.srcObject = stream;
			view.autoplay = true;
			view.playsInline = true;

			onAddStreamPeerMediaStream(stream.id, view);
		}
	};
	_jc.oniceconnectionstatechange = function (state) {
		console.log('oniceconnectionstatechange', state, icestate);
		if (state == 'disconnected') {
			layer.alert(
				'La conexión de red ICE es anormal, ¡compruebe la configuración de red!',
				{
					btn: ['Confirmar'],
				},
				function () {
					layer.closeAll();
				},
			);
		}
		icestate = state;
		// if(state == 'failed'){
		// 	hangupMeeting();
		// 	$("#remoteVideo").find('video').remove();
		// 	join({"audio": true, "video": { 'facingMode': "user" }});
		// }
	};
}

function getMedia() {
	try {
		navigator.mediaDevices
			.getUserMedia({ audio: true, video: true })
			.then(function () {})
			.catch(function (err) {
				alert('没有找到媒体设备');
				disconnect();
			});
	} catch (err) {
		alert(err); // 可执行
	}
}

function trace(txt) {
	$('#debug')[0].innerHTML = txt + '<br>' + $('#debug')[0].innerHTML;
}

/**
 * 加入会议
 * 打开音频关闭视频以此类推{"audio": true, "video": false}
 * @param constraints
 */
function join(constraints) {
	if (localStorage.toid == '' || localStorage.toid == localStorage.username) {
		console.log('invalid toid');
		return;
	}

	navigator.mediaDevices
		.getUserMedia(constraints)
		.then(function (stream) {
			// alert(JSON.stringify(constraints));
			// alert(JSON.stringify(stream.getTracks()[0].getSettings()));
			try {
				_jc.call(
					{
						iceServers: [
							{
								urls: [localStorage.stun],
								username: localStorage.stunid,
								credential: localStorage.stunpwd,
							},
						],
					},
					stream,
					localStorage.toid,
				);
			} catch (err) {
				console.log('old stream');
				_jc.call_old(
					{
						iceServers: [
							{
								urls: [localStorage.stun],
								username: localStorage.stunid,
								credential: localStorage.stunpwd,
							},
						],
					},
					stream,
					localStorage.toid,
				);
			}
		})
		.catch(function (err) {
			console.log('Audiovisual equipment not found');
			alert('El micrófono no se enciende');
			var constraints = { audio: false, video: true };
			_jc.call(
				{
					iceServers: [
						{
							urls: [localStorage.stun],
							username: localStorage.stunid,
							credential: localStorage.stunpwd,
						},
					],
				},
				constraints,
				localStorage.toid,
			);
		});
}

/**
 * 改编通话类型
 * 打开音频关闭视频以此类推{"audio": true, "video": false}
 * @param constraints
 */
function update(constraints) {
	if (!_jc || !_jc.update) {
		return;
	}
	_jc.update(constraints);
}

//挂起
function hangupMeeting() {
	_jc.hangup();
}

//关闭连接
function disconnect() {
	// if (!_jc) return;
	sd = 1;
	localStorage.clear();
	_jc.close();
	window.clearInterval(timer);
	$('#connect_conference').show();
	$('#conference').hide();
	$('.inner').css('background', '#000');
}

function onmsg(txt) {
	if (txt.substring(0, 2) == '\r\n') {
		//large string: help or stats
		txt = txt.replace(/\</g, '&lt;');
		txt = txt.replace(/\>/g, '&gt;');
		console.log(txt);
		return;
	}
	var json;
	try {
		json = JSON.parse(txt);
	} catch (error) {
		console.log(txt);
		return;
	}
	var cmd = json.cmd,
		val = json.val;
	console.log(txt);
	if (cmd == 'onactorstate') {
		// onActorState(val);
		onState(val, 1);
	} else if (cmd == 'onactorleave') {
		onActorLeave(val);
	} else if (cmd == 'onconfstate') {
		onConfState(val);
	} else if (cmd == 'onselfstate') {
		// onSelfState(val);
		onState(val, 0);
	} else if (cmd == 'oniminfochat') {
		var message = JSON.parse(val.MtcImInfoContentKey);
		var obj = {};
		obj.username = message.from;
		obj.msg = message.msg;
		obj.uri = val.MtcImUserUriKey;
		obj.type = val.MtcImInfoTypeKey;
		objJson = JSON.stringify(obj);
		onIminfoChat(objJson);
		var shareKey = JSON.parse(val.MtcImInfoContentKey);
		var userKey = val.MtcImUserUriKey;
		if (shareKey.hoster == 'hoster') {
			var _mode = 12; //$("#iMode").val();
			var _scsMode = 1;
			var _bigSmallActor = userKey;
			$('.free').stop().hide();
			$('.nshare').stop().hide();
			$('.mshare').stop().show();
			$('.usshare').stop().show();
			$('#share').removeClass('share_close').addClass('share_open');
			console.log(_mode, _scsMode, _bigSmallActor);
			setMergeMode(_mode, _scsMode, _bigSmallActor);
		}
		if (shareKey.hoster == 'hosterOver') {
			var _mode = $('#iMode').val();
			var _scsMode = 1;
			var _bigSmallActor = userKey; //$("#iBigSmallActor").val();
			$('.mshare').stop().hide();
			$('.usshare').stop().hide();
			$('.free').stop().show();
			$('.nshare').stop().show();
			$('#share').removeClass('share_open').addClass('share_close');
			setMergeMode(_mode, _scsMode, _bigSmallActor);
		}
	} else if (cmd == 'onconfchat') {
		console.log(val.from + ': ' + val.text);
		onConfChat(val);
	} else {
		console.log(cmd + (val ? ' ok' : ' failed'));
		return;
	}
}

// 获取音视频状态type 0本地 1其他成员
function onState(data, type) {
	if (type == 0) {
		var state = data.state;
		var selfState = {
			enableAudio: Boolean(state & 8),
			enableVideo: Boolean(state & 4),
		};
		onSelfState(data, selfState);
	} else {
		for (i in data) {
			var state = data[i].state;
			var selfState = {
				enableAudio: Boolean(state & 8),
				enableVideo: Boolean(state & 4),
			};
			onActorState(data, selfState);
		}
	}
}

//关闭麦克风或者关闭视频
function mute(audio, video) {
	_jc.mute(audio, video);
}

//关闭麦克风
function closeMic() {
	var txt = '@setstate 0x8 0x0';
	if (txt.substring(0, 1) == '@')
		txt = '@' + localStorage.toid + txt.substring(1);
	_jc.send(txt, localStorage.toid);
}

//打开麦克风
function openMic() {
	var txt = '@setstate 0x8 0x8';
	if (txt.substring(0, 1) == '@')
		txt = '@' + localStorage.toid + txt.substring(1);
	_jc.send(txt, localStorage.toid);
}

//打开摄像头
function openCamera() {
	var txt = '@setstate 0x4 0x4';
	if (txt.substring(0, 1) == '@')
		txt = '@' + localStorage.toid + txt.substring(1);
	_jc.send(txt, localStorage.toid);
}

//关闭摄像头
function closeCamera() {
	var txt = '@setstate 0x4 0x0';
	if (txt.substring(0, 1) == '@')
		txt = '@' + localStorage.toid + txt.substring(1);
	_jc.send(txt, localStorage.toid);
}

//获取房间号
function getRoomId() {
	return localStorage.roomId;
}

//打开屏幕共享
function shareScreen() {
	if (_jc.share) {
		_jc.share(true);
	}
}

//关闭屏幕共享
function closeShareScreen() {
	if (_jc.share) {
		_jc.share(false);
	}
}

//录制屏幕
function record() {
	var room = localStorage.confNum;
	var command =
		'{"cmd":"StartRecord","Video":true,"Storage":{"Protocol":"","AccessKey":"","SecretKey":"","BucketName":"","FileKey":"' +
		room +
		'/' +
		localStorage.username +
		Date.parse(new Date()) +
		'.mp4","SplitFileSize":10240}}';
	var txt =
		'@sendtext ' +
		BASE64.encoder(command) +
		' [username:delivery_' +
		room +
		'@delivery.cloud.justalk.com]';

	if (txt.substring(0, 1) == '@')
		txt = '@' + localStorage.toid + txt.substring(1);
	_jc.send(txt, localStorage.toid);

	$('#rec').attr('onclick', 'closeRecord()');
	$('#rec').text('Detener la grabación');
	$('.record_time').stop().show();
	time_record();

	// $("#rec img").attr('src','./images/recording_b@2x.png');
	// $("#rec").attr('onclick','closeRecord()');
}

//关闭屏幕录制
function closeRecord() {
	var room = localStorage.confNum;
	var command = '{"cmd":"StopRecord"}';
	var txt =
		'@sendtext ' +
		BASE64.encoder(command) +
		' [username:delivery_' +
		room +
		'@delivery.cloud.justalk.com]';

	if (txt.substring(0, 1) == '@')
		txt = '@' + localStorage.toid + txt.substring(1);
	_jc.send(txt, localStorage.toid);

	$('#rec').attr('onclick', 'record()');
	$('#rec').text('Iniciar grabación');
	$('.record_time').stop().hide();

	window.clearInterval(timer_record);

	$('.showMessage').fadeIn();
	window.setTimeout(function () {
		$('.showMessage').fadeOut(2000);
	}, 3000);

	// $("#rec img").attr('src','./images/recording@2x.png');
	// $("#rec").attr('onclick','record()');
}

//计时
function time_record() {
	$('.recordNum').text('00:00:00');
	rhour = rminute = rsecond = 0;
	timer_record = setInterval(times_record, 1000);
}
function times_record() {
	rsecond = parseInt(rsecond) + 1;
	if (rsecond >= 60) {
		rsecond = 00;
		rminute = parseInt(rminute) + 1;
	}
	if (rminute >= 60) {
		rminute = 00;
		rhour = parseInt(rhour) + 1;
	}
	var h = rhour < 10 ? '0' + rhour : rhour;
	var m = rminute < 10 ? '0' + rminute : rminute;
	var s = rsecond < 10 ? '0' + rsecond : rsecond;
	$('.recordNum').text(h + ':' + m + ':' + s);
}

//订阅某人state（0为订阅,1为取消订阅）
function subscribe(uri, state) {
	var txt = '@' + localStorage.toid + 'vsubscribe' + ' ' + uri + ' ' + state;
	result = _jc.send(txt, localStorage.toid);
	if (result == 0) return 'success';
	return 'failed';
}

//发送im信息
function sendIm(message, uid) {
	var txt = '@imsendinfo webim ' + message + ' ' + uid;
	if (txt.substring(0, 1) == '@')
		txt = '@' + localStorage.toid + txt.substring(1);
	console.log(txt);
	_jc.send(txt, localStorage.toid);
}

//修改分辨率
function modifyResolution(resolution, _bigSmallActor) {
	var _width = 640;
	var _height = 360;
	var _mode = $('#iMode').val();
	var _scsMode = $('#iScsMode').val();
	var _fps = 24;
	// var _bigSmallActor = "[username:null@sample.cloud.justalk.com]";//$("#iBigSmallActor").val();

	if (resolution.indexOf(localStorage.videoHeight) < 0) {
		if (resolution == '90P') {
			_width = 160;
			_height = 90;
		} else if (resolution == '180P') {
			_width = 320;
			_height = 180;
		} else if (resolution == '360P') {
			_width = 640;
			_height = 360;
		} else if (resolution == '720P') {
			_width = 1280;
			_height = 720;
		} else if (resolution == '1080P') {
			_width = 1920;
			_height = 1080;
		} else {
			txt = '@' + localStorage.toid + 'publish 0';
			localStorage.preResolution = 6;
			localStorage.removeItem('videoHeight');
			_jc.send(txt, localStorage.toid);

			$('#remoteVideo').find('video').remove();

			return;
		}

		var txt =
			'@' +
			localStorage.toid +
			'setmerge_i' +
			' ' +
			_width +
			' ' +
			_height +
			' ' +
			_mode +
			' ' +
			_scsMode +
			' ' +
			_fps +
			' ' +
			_bigSmallActor;

		_jc.send(txt, localStorage.toid);

		if (localStorage.preResolution == 6) {
			_jc.send('@' + localStorage.toid + 'publish 1', localStorage.toid);
		}
		localStorage.preResolution = 1;

		if (!/iPhone|iPod|Safari|safari/i.test(navigator.userAgent)) {
			$('#remoteVideo').find('video').remove();
		}
	}
}

function setMergeMode(mode, scsMode, bigSmallActor) {
	if (localStorage.toid == '') return console.log('invalid toid');
	if (!_jc) return;
	var _mode = mode;
	var _scsMode = scsMode;
	var _bigSmallActor = bigSmallActor;
	var txt =
		'@' +
		localStorage.toid +
		'setmergemode_i' +
		' ' +
		_mode +
		' ' +
		_scsMode +
		' ' +
		_bigSmallActor;
	console.log(txt);
	ret = _jc.send(txt, localStorage.toid);
}

function sendMessage(txt) {
	console.log(txt);
	if (localStorage.toid == '') return trace('invalid toid');
	if (txt.substring(0, 1) == '@')
		txt = '@' + localStorage.toid + txt.substring(1);
	_jc.send(txt, localStorage.toid);
}

function get_again() {
	console.log('777', sd, offlineNum, icestate);
	if (sd < 1) {
		// connect_again();
		// offlineNum+=1;
		if (_jc.call) {
			hangupMeeting();
			$('#remoteVideo').find('video').remove();
			_jc.call(null, { audio: true, video: true }, localStorage.toid);
		} else {
			discon();
			connect_btn();
		}
		// hangupMeeting();
		// $("#remoteVideo").find('video').remove();
		// _jc.call(null,{ "audio": true, "video": true },localStorage.toid);
		// if(offlineNum>0){
		// console.log("请检测网络连接");
		// discon();
		// connect_btn();
		// // http_st +=1;
		// // if(_jc){
		// // setTimeout(_jc.getData,1000);
		// // // setTimeout(get_again,2000);
		// // }else{
		// // discon();
		// // connect_btn();
		// // }
		// }else{
		// discon();
		// connect_btn();
		// // if(icestate=="connected"){
		// // // http_st = 0;
		// // offlineNum = 0;
		// // return;
		// // }else if(icestate=="checking"){
		// // icestate = "checkingtwo";
		// // setTimeout(get_again,1000);
		// // }else if(icestate=="checkingtwo"){
		// // icestate = "checkingthree";
		// // discon();
		// // connect_btn();
		// // }else if(icestate=="disconnected"){
		// // hangupMeeting();
		// // $("#remoteVideo").find('video').remove();
		// // _jc.call(null,{ "audio": true, "video": true },localStorage.toid);
		// // icestate = ""
		// // // setTimeout(get_again,3000);
		// // }else{
		// // discon();
		// // connect_btn();
		// // }
		// }
	} else {
		console.log('已经关闭');
		discon();
		offlineNum = 0;
	}
}

async function fGetError(error) {
	$('#error_msg').text(error);
	//console.log(error.name + ': ' + error.message + (error.number || ""));
	console.log(
		'666666666',
		error.name + ': ' + error.message + (error.number || ''),
	);
	if (error.message == 'http-conference failed') {
		//$('#error_msg').css("display",'block');
		//$('#connect').attr("disabled",false);
		await sleep(1000);
		// offlineNum+=1;
		if (offlineNum > 15) {
			// connect_btn();
			layer.alert(
				'No se puede conectar a la red, compruebe la configuración de red.',
				{
					btn: ['Confirmar'],
				},
				function () {
					layer.closeAll();
				},
			);
			discon();
		} else {
			get_again();
		}
	} else if (error.message.indexOf('http') > 0) {
		await sleep(1000);
		// offlineNum+=1;
		if (offlineNum > 15) {
			// connect_btn();
			layer.alert(
				'No se puede conectar a la red, compruebe la configuración de red.',
				{
					btn: ['Confirmar'],
				},
				function () {
					layer.closeAll();
				},
			);
			discon();
		} else {
			get_again();
		}
	} else if (error.number == '2003' || error.number == '2004') {
		if (offlineNum > 0) {
			// connect_btn();
			layer.alert(
				'Tiempo de espera de la solicitud' +
					error.number +
					'，compruebe la configuración de la red.',
				{
					btn: ['Confirmar'],
				},
				function () {
					layer.closeAll();
				},
			);
			discon();
		} else {
			discon();
			offlineNum += 1;
			connect_btn();
		}
	} else {
		//$('#error_msg').css("display",'block');
		//$('#connect').attr("disabled",false);
		onError(error);
		discon();
		// offlineNum=0;
	}
}

function sleep(time) {
	//睡眠
	offlineNum += 1;
	return new Promise(resolve => setTimeout(resolve, time));
}

function discon() {
	$('.nclose').stop().hide();
	$('.sclose').stop().show();
	hangupMeeting();
	disconnect();
	$('#actorList').empty();
	$('#remoteVideo').find('video').remove();
	document.getElementById('localVideo').srcObject = null;
	$('.wait').stop().hide();
	$('.sure').stop().show();
}

function deviceEventListener() {
	var flg1 = true,
		flg2 = true;
	var videoElement = setInterval(function () {
		try {
			console.log(navigator.mediaDevices);
			navigator.mediaDevices
				.enumerateDevices()
				.then(function (items) {
					let arr = [],
						len = 0;
					arr = unique(items);
					len = arr.length;
					if (len % 2 === 0) {
						// console.log('沒插耳機');
						if (flg1) {
							flg1 = false;
							flg2 = true;
							$('#sound').stop().show();
							$('#headset').stop().hide();
						}
					} else {
						// console.log('插入了耳機');
						if (flg2) {
							flg1 = true;
							flg2 = false;
							$('#sound').stop().hide();
							$('#sound')
								.removeClass('sound_close')
								.addClass('sound_open');
							$('#headset').stop().show();
							openSound();
						}
					}
				})
				.catch(error => {
					$('#sound').stop().show();
					$('#headset').stop().hide();
					window.clearInterval(videoElement);
					alert(
						'El dispositivo no puede obtener una lista de dispositivos de entrada y salida de medios',
					);
					console.log(error);
				});
		} catch {
			$('#sound').stop().show();
			$('#headset').stop().hide();
			window.clearInterval(videoElement);
			alert(
				'El dispositivo no puede obtener una lista de dispositivos de entrada y salida de medios',
			);
			console.log(
				'El dispositivo no puede obtener una lista de dispositivos de entrada y salida de medios',
			);
		}
	}, 3000);
}
function unique(items) {
	var arr = [];
	items.forEach(function (item) {
		if (arr.length == 0) {
			arr.push(item.deviceId);
		} else {
			var deviceid = item.deviceId,
				str = arr.toString();
			if (str.indexOf(deviceid) == -1) {
				arr.push(deviceid);
			}
		}
	});
	return arr;
}
