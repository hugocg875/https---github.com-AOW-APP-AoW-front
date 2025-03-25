var rhour, rminute, rsecond, timer_record, thisStream;
var devices = {};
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
	var timestamp1 = new Date().getTime();
	console.log(timestamp1);
	try {
		_jc = new WebRTC(
			{
				id: username,
				url: url,
				//'__TEST_INSTANCE__':'test1',
				//'MtcConfVideoSquareKey':true,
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
					mtcConfCapacityKey: 100,
					// "mtcConfVideoSquareKey": true,
				},
			},
			trace,
		);
		sd = 0;
	} catch (error) {
		console.log(error);
		$('#error_msg').css('display', 'block');
		//$('#connect').attr("disabled",false);
		//console.log(error.name + ': ' + error.message + (error.number || ""));
		trace(error.name + ': ' + error.message + (error.number || ''));
		return;
	}
	_jc.onerror = fGetError; //function (error) {
	//$('#error_msg').text(error);

	//console.log(error.name + ': ' + error.message + (error.number || ""));
	//trace(error.name + ': ' + error.message + (error.number || ""));
	//disconnect();
	//$('#error_msg').css("display",'block');
	// $('#connect').attr("disabled",false);
	//onError(error);
	//};
	_jc.onopen = function (id, config) {
		console.log(id, config);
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
		console.log('55555', type);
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
	};
}

function getMedia() {
	try {
		navigator.mediaDevices
			.getUserMedia({ audio: true, video: true })
			.then(function () {})
			.catch(function (err) {
				alert('No se han encontrado equipos multimedia');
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
			alert(
				'El micrófono no se enciende. Compruebe los permisos del navegador.',
			);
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
	var ua = navigator.userAgent.toLowerCase(); //浏览器判断
	if (ua.indexOf('safari') > -1 && ua.indexOf('chrome') == -1) {
	} else if (thisStream) thisStream.getVideoTracks()[0].stop();
	sd = 1;
	console.log('eerwerew', sd);
	localStorage.clear();
	try {
		// _jc.onclose;
		_jc.close();
	} catch (e) {
		console.error('close', e);
	}
	window.clearInterval(timer);
	$('#connect_conference').show();
	$('#conference').hide();
	$('.inner').css('background', '#000');
	$('.modeImg').eq(0).show().siblings().hide();
	$('.iMode').eq(0).addClass('active').siblings().removeClass('active');
	$('.ordinary .shareImg').eq(0).show().siblings().hide();
	$('.host .shareImg').eq(0).show().siblings().hide();
	$('.list .iScsMode')
		.eq(0)
		.addClass('active')
		.siblings()
		.removeClass('active');
	$('.hosList .iScsMode')
		.eq(0)
		.addClass('active')
		.siblings()
		.removeClass('active');
	$('.record img').eq(0).show().siblings().hide();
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
		console.log(shareKey);
		var userKey = val.MtcImUserUriKey;
		if (shareKey.hoster == 'hoster') {
			let _mode = 1; //$("#iMode").val(); // 12 bigSmallTop 开始屏幕共享的时候应该还是正常的
			let _scsMode = 1;
			let _bigSmallActor = userKey;
			share_open(_mode, _scsMode, _bigSmallActor);
		}
		if (shareKey.hoster == 'hosterOver') {
			let _mode = $('#iMode').val();
			let _scsMode = 1;
			let _bigSmallActor = userKey; //$("#iBigSmallActor").val();
			share_close(_mode, _scsMode, _bigSmallActor);
		}
	} else if (cmd == 'onconfchat') {
		console.log(val.from + ': ' + val.text);
		onConfChat(val);
	} else {
		console.log(cmd + (val ? ' ok' : ' failed'));
		return;
	}
}
// 用户操作屏幕共享操作
function share_open(_mode = 1, _scsMode = 1, _bigSmallActor) {
	$('.free').stop().hide();
	$('.nshare').stop().hide();
	$('.mshare').stop().show();
	$('.usshare').stop().show();
	$('#share').removeClass('share_close').addClass('share_open');
	console.log(_mode, _scsMode, _bigSmallActor);
	setMergeMode(_mode, _scsMode, _bigSmallActor);
}
// 用户结束屏幕共享操作
function share_close(_mode = $('#iMode').val(), _scsMode = 1, _bigSmallActor) {
	$('.mshare').stop().hide();
	$('.usshare').stop().hide();
	$('.free').stop().show();
	$('.nshare').stop().show();
	$('#share').removeClass('share_open').addClass('share_close');
	console.log(_mode, _scsMode, _bigSmallActor);
	setMergeMode(_mode, _scsMode, _bigSmallActor);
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
	navigator.mediaDevices
		.getDisplayMedia({
			video: true,
		})
		.then(stream => {
			var uid = $('.othersM');
			localStorage.shareHoster = 1;
			_jc.change(stream);
			sendMessage('@setmergecapture 1');
			// share_open(1, 1, $("#iBigSmallActor").val())
			let _bigSmallActor = `[username:${localStorage.username}@sample.cloud.justalk.com]`;
			share_open(1, 1, _bigSmallActor);
			thisStream = stream;
			$('.header').stop().hide();
			$('.bottom').stop().hide();
			$('.host').find('.shareImg').hide();
			$('.host').find('.shareImg').eq(0).show();
			$('.host').find('.iScsMode').removeClass('active');
			$('.host').find('.iScsMode').eq(0).addClass('active');
			$('.top').stop().show();
			if (localStorage.shareHoster == 1) {
				var member = $('.othersM');
				var mess = JSON.stringify({
					hoster: 'hoster',
					MtcConfNumberKey: localStorage.confNum,
				});
				for (var i = 0; i < member.length; i++) {
					var uid = member.eq(i).attr('data');
					sendIm(mess, uid);
				}
			}
			stream.getVideoTracks()[0].onended = function (evt) {
				closeOption();
			};
		})
		.catch(error => {
			console.log(error);
			localStorage.removeItem('shareHoster');
			alert('Fallo de pantalla compartida');
		});
}

//关闭屏幕共享
function closeShareScreen() {
	var ua = navigator.userAgent.toLowerCase(); //浏览器判断
	if (ua.indexOf('safari') > -1 && ua.indexOf('chrome') == -1) {
	} else thisStream.getVideoTracks()[0].stop();
	closeOption();
	let _mode = $('#iMode').val();
	let _scsMode = 1;
	// let _bigSmallActor = $("#iBigSmallActor").val();; //$("#iBigSmallActor").val();
	let _bigSmallActor = `[username:${localStorage.username}@sample.cloud.justalk.com]`;
	share_close(_mode, _scsMode, _bigSmallActor);
}

function closeOption() {
	localStorage.removeItem('shareHoster');
	hangupMeeting();
	$('#remoteVideo').find('video').remove();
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
		{ audio: true, video: true },
		localStorage.toid,
	);
	$('.top').stop().hide();
	$('.header').stop().show();
	$('.bottom').stop().show();
	// var txt={"cmd":"onconfchat", "val":{"from":localStorage.toid, "text":"hosterOver"}};
	// _jc.send(txt, localStorage.toid);
	var member = $('.othersM');
	var mess = JSON.stringify({
		hoster: 'hosterOver',
		MtcConfNumberKey: localStorage.confNum,
	});
	for (var i = 0; i < member.length; i++) {
		var uid = member.eq(i).attr('data');
		sendIm(mess, uid);
	}
	if ($('#mic').hasClass('mic_close')) {
		$('.mic').removeClass('mic_close').addClass('mic_open');
		$('.mute').stop().hide();
		$('.voice').stop().show();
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

	$('.nrec').stop().hide();
	$('.srec').stop().show();
	$('#rec').attr({ onclick: 'closeRecord()', title: 'Detener la grabación' });
	$('#rec_top').attr({
		onclick: 'closeRecord()',
		title: 'Detener la grabación',
	});
	$('.record_time').stop().show();
	time_record();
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

	$('.srec').stop().hide();
	$('.nrec').stop().show();
	$('#rec').attr({ onclick: 'record()', title: 'Iniciar grabación' });
	$('#rec_top').attr({ onclick: 'record()', title: 'Iniciar grabación' });
	$('.record_time').stop().hide();
	window.clearInterval(timer_record);

	alert('Grabación finalizada');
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

//订阅某人state（1为订阅,0为取消订阅）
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

// 发送全局消息
function sendtext(message, uid) {
	var txt;
	if (uid) txt = '@sendtext ' + message + ' ' + uid;
	else txt = '@sendtext ' + message;
	if (txt.substring(0, 1) == '@')
		txt = '@' + localStorage.getItem('toid') + txt.substring(1);
	_jc.send(txt, localStorage.getItem('toid'));
}

//修改分辨率
function modifyResolution(resolution, _bigSmallActor) {
	var _width = 640;
	var _height = 360;
	var _mode = $('#iMode').val();
	var _scsMode = $('#iScsMode').val();
	var _fps = 24;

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
			// txt = "@" + localStorage.toid + "publish 0";
			txt = '@' + localStorage.toid + 'publish 1'; //1不接收 0接收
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

		// if(localStorage.preResolution == 6){
		//     _jc.send("@"+localStorage.toid+"publish 1", localStorage.toid);
		// }
		localStorage.preResolution = 1;
		// safari浏览器不要移除 video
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
	console.log(txt, 'gygy444');
	console.log(localStorage.toid);
}

function get_again() {
	console.log('777', sd, offlineNum, icestate);
	if (sd < 1) {
		if (_jc.call) {
			hangupMeeting();
			$('#remoteVideo').find('video').remove();
			_jc.call(null, { audio: true, video: true }, localStorage.toid);
		} else {
			discon();
			connect_btn();
		}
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
					'，compruebe la configuración de la red！',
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
		if (error.message == 'Requested device not found') {
			deviceDisabled();
		} else if (
			error.message ==
			"Failed to execute 'setRemoteDescription' on 'RTCPeerConnection': Failed to set remote answer sdp: Called in wrong state: kStable"
		) {
			console.log('未知错误：setRemoteDescription');
			get_again();
		} else if (
			error.message ==
			"Failed to execute 'addIceCandidate' on 'RTCPeerConnection': The provided value is not of type '(RTCIceCandidateInit or RTCIceCandidate)'"
		) {
			console.log('未知错误：addIceCandidate');
			get_again();
		} else {
			onError(error);
			discon();
		}
		// offlineNum=0;
	}
}

function sleep(time) {
	//睡眠
	offlineNum += 1;
	return new Promise(resolve => setTimeout(resolve, time));
}

function deviceDisabled() {
	layer.alert(
		'La cámara se ha apagado o desenchufado, asegúrese de que el dispositivo es normal y vuelva a intentarlo.',
		{
			btn: ['Confirmar'],
		},
		function () {
			if (isLogin()) {
				get_again();
			}

			layer.closeAll();
		},
	);
}
