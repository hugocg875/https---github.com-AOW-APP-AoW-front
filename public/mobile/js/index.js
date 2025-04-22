var hour, minute, second, timer;
var APPKEY_config = '36731340dcf305c7c5234096';
var yvoice =
	'<img class="yvoice" onclick="micSwitch();" src="./images/webrtc_menber_open@2x.png">';
var nvoice =
	'<img class="nvoice" onclick="micSwitch();" src="./images/webrtc_menber_mute@2x.png">';
var nvideo =
	'<img class="nvideo" onclick="videoSwitch();" src="./images/webrtc_menber_video_selected@2x.png">';
var yvideo =
	'<img class="yvideo" onclick="videoSwitch();" src="./images/webrtc_menber_video@2x.png">';
var sd = 0,
	http_st = 0,
	icestate = '',
	offlineNum = 0; //断网重连
var ua = window.navigator.userAgent.toLowerCase();
$(function () {
	var clarity = '360P',
		bcolor = '#000000',
		shareTag = '';
	if (ua.indexOf('iphone') > -1) {
		$('.incompatible-and').hide();
		if (
			ua.match(/MicroMessenger/i) == 'micromessenger' ||
			ua.match(/QQ/i) == 'qq' ||
			ua.indexOf('qq') > -1 ||
			ua.indexOf('dingtalk') > -1
		) {
			$('.incompatible-ios').show();
		} else {
			$('.incompatible-ios').hide();
		}
	} else if (ua.indexOf('android') > -1) {
		$('.incompatible-ios').hide();
		if (ua.indexOf('dingtalk') > -1) {
			$('.incompatible-and').show();
		} else {
			$('.incompatible-and').hide();
		}
	}
	//会议连接按钮点击，连接会议
	$('#connect').click(function () {
		$('.sure').stop().hide();
		$('.wait').stop().show();

		const meetUsername = localStorage.getItem('meetUsername');
		const meetRoomId = localStorage.getItem('meetRoomId');
		const meetNickName = localStorage.getItem('meetNickName');
		const meetPassword = localStorage.getItem('meetPassword');

		var obj = {};
		obj.username = meetUsername;
		obj.roomId = meetRoomId;
		obj.nickName = meetNickName;
		obj.password = meetPassword;
		obj.confPwd = meetPassword;
		obj.appKey = APPKEY_config;
		obj.mediaType = '1';
		obj.url = $('#url').val();
		var login_checked = $('#connect_conference').validate();

		if (login_checked.form()) {
			createMeeting(obj);
			time();
		} else {
			$('.sure').stop().show();
			$('.wait').stop().hide();
		}
		$('#resolution').val(3);
		$('.resolution')
			.eq(2)
			.addClass('active')
			.siblings()
			.removeClass('active');
		window.onbeforeunload = function (event) {
			localStorage.clear();
		};
	});
	//麦克风按钮点击，开启或关闭麦克风
	$('#mic').click(function () {
		// if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
		//     console.log('不支持获取设备信息！');
		// }
		// navigator.mediaDevices.enumerateDevices()
		// .then(function(items) {
		//     console.log(JSON.stringify(items));
		// })
		micSwitch();
	});

	// 视频按钮点击，开启或关闭
	$('#video').click(function () {
		videoSwitch();
	});

	$('#sound').click(function () {
		if ($(this).hasClass('sound_open')) {
			$(this).removeClass('sound_open').addClass('sound_close');
			closeSound();
		} else {
			$(this).removeClass('sound_close').addClass('sound_open');
			openSound();
		}
	});

	$('.tcolor').click(function () {
		var $self = $(this);
		$self.addClass('active').siblings().removeClass('active');
		bcolor = $self.attr('data');
	});
	$('.colBtn').click(function () {
		$('.inner').css('background', bcolor);
		$('#bacSet').stop().hide();
		$('#conference').show();
	});

	$('.userHeader img').click(function () {
		var $self = $(this),
			val = $('#resolution').val();
		$self.parent().parent().hide();
		$('#conference').show();
		$('.resolution')
			.eq(val - 1)
			.addClass('active')
			.siblings()
			.removeClass('active');
	});

	$('#disconnect').click(function () {
		const watchImei = localStorage.getItem('meetWatchImei');
		hangupMeeting();
		disconnect();
		offlineNum = 0;
		fetch(
			`https://api-developers.angelsonwatch.com/watch/socket/videocall/cancel-request/${watchImei}`,
			{
				method: 'POST', // Método de la solicitud
			},
		)
			.then(() => {
				window.location.href = '/';
			})
			.catch(error => {
				console.error('Excepción del catch', error); // Manejador de errores
			});
		window.location.href = '/';
		// $("#actorList").empty();
		// $("#remoteVideo").find('video').remove();
		// document.getElementById('localVideo').srcObject = null;
		// $(".wait").stop().hide();
		// $(".sure").stop().show();
	});

	$('#share')
		.find('li')
		.click(function () {
			var $self = $(this);
			$('.nshare').stop().hide();
			$('.shared').stop().show();
			if ($self.hasClass('wSet')) {
				if ($('.shared').is(':visible')) {
					$self.removeClass('share_close').addClass('share_open');
					shareScreen();
				} else {
					$self.removeClass('share_open').addClass('share_close');
					closeShareScreen();
				}
			}
		});
	$('.user').click(function () {
		$('#conference').hide();
		$('#userSet').show();
	});

	$('.resolution').click(function () {
		var $self = $(this);
		$self.addClass('active').siblings().removeClass('active');
		clarity = $self.find('span').text();
	});
	$('.resBtn').click(function () {
		modifyResolution(clarity);
		$('#resolution').val($('.resolution.active').attr('tag'));
		$('#resolutionSet').stop().hide();
		$('#conference').show();
		$('.nvoice').stop().hide();
		$('.voice').stop().show();
	});

	$('.vSet').click(function () {
		$('#conference').hide();
		$('#resolutionSet').show();
	});
	$('.bSet').click(function () {
		$('#conference').hide();
		$('#bacSet').show();
	});
	$('.wSet').click(function () {
		if (!$(this).hasClass('no')) {
			$('#conference').hide();
			$('#modeSet').show();
		}
	});

	$('.iMode').click(function () {
		var $self = $(this);
		$self.addClass('active').siblings().removeClass('active');
		$('#iMode').val($(this).attr('tag'));

		//全列开启按钮
		if ($('#iMode').val() > 2) {
			var actList = $('#actorList').find('.member');
			for (var j = 0; j < actList.length; j++) {
				var id = actList.eq(j).attr('id');
				var data = actList.eq(j).attr('data');
				if (data) {
					$('#' + id)
						.find('.bscr')
						.show();
				}
			}
		} else {
			var actList = $('#actorList').find('.member');
			for (var j = 0; j < actList.length; j++) {
				var id = actList.eq(j).attr('id');
				var data = actList.eq(j).attr('data');
				if (data) {
					$('#' + id)
						.find('.bscr')
						.hide();
				}
			}
		}

		// var _mode = $("#iMode").val();
		// var _scsMode = $("#iScsMode").val();
		// var _bigSmallActor = $("#iBigSmallActor").val();
		// /*if($("iBigSmallActor").selectedIndex >= 0)
		//     _bigSmallActor = $("iBigSmallActor").value;*/
		// setMergeMode(_mode,_scsMode,_bigSmallActor);
	});

	// $(".iMode").click(function(){
	//     $(this).addClass("active").siblings().removeClass("active");
	//     $("#iMode").val($(this).attr('tag'));
	//     var _mode = $("#iMode").val();
	//     var _scsMode = $("#iScsMode").val();
	//     var _bigSmallActor = $("#iBigSmallActor").val();
	//     setMergeMode(_mode,_scsMode,_bigSmallActor);
	// });

	$('.iScsMode').click(function () {
		var $self = $(this);
		$self.addClass('active').siblings().removeClass('active');
		$('#iScsMode').val($self.attr('tag'));

		// var _mode = $("#iMode").val();
		// var _scsMode = $("#iScsMode").val();
		// var _bigSmallActor = $("#iBigSmallActor").val();

		// setMergeMode(_mode,_scsMode,_bigSmallActor);
	});

	$('.modBtn').click(function () {
		var _mode = $('#iMode').val();
		var _scsMode = $('#iScsMode').val();
		var _bigSmallActor = $('#iBigSmallActor').val();
		setMergeMode(_mode, _scsMode, _bigSmallActor);
		$('#modeSet').hide();
		$('#conference').show();
	});

	$('.tgrey').click(function () {
		var $self = $(this),
			$ul = $self.find('ul');
		if ($self.hasClass('share_open')) {
			layer.msg('正在屏幕共享！', { icon: 5 });
			return;
		}
		if ($ul.css('display') == 'none') {
			$ul.show();
		} else {
			$ul.hide();
		}
		$self.siblings().find('ul').hide();
	});

	$('#sendmsg').click(function () {
		var txt = $('#message').val();
		sendMessage(txt);
	});
});

function connect() {
	$('.sure').stop().hide();
	$('.wait').stop().show();

	const meetUsername = localStorage.getItem('meetUsername');
	const meetRoomId = localStorage.getItem('meetRoomId');
	const meetNickName = localStorage.getItem('meetNickName');
	const meetPassword = localStorage.getItem('meetPassword');

	var obj = {};
	obj.username = meetUsername;
	obj.roomId = meetRoomId;
	obj.nickName = meetNickName;
	obj.password = meetPassword;
	obj.confPwd = meetPassword;
	obj.appKey = APPKEY_config;
	obj.mediaType = '1';
	obj.url = $('#url').val();
	var login_checked = $('#connect_conference').validate();

	if (login_checked.form()) {
		createMeeting(obj);
		time();
	} else {
		$('.sure').stop().show();
		$('.wait').stop().hide();
	}
	$('#resolution').val(3);
	$('.resolution').eq(2).addClass('active').siblings().removeClass('active');
	window.onbeforeunload = function (event) {
		localStorage.clear();
	};
}

function connect_btn() {
	$('.sure').stop().hide();
	$('.wait').stop().show();
	var obj = {};
	obj.username = $('#uid').val();
	obj.roomId = $('#roomid').val();
	obj.nickName = $('#uid').val();
	obj.password = '123456';
	obj.confPwd = $('#confPwd').val() != '' ? $('#confPwd').val() : '123456';
	obj.appKey = APPKEY_config;
	obj.mediaType = '1';
	obj.url = $('#url').val();
	var login_checked = $('#connect_conference').validate();

	if (login_checked.form()) {
		createMeeting(obj);
		time();
	} else {
		$('.sure').stop().show();
		$('.wait').stop().hide();
	}
	$('#resolution').val(3);
	$('.resolution').eq(2).addClass('active').siblings().removeClass('active');
	window.onbeforeunload = function (event) {
		localStorage.clear();
	};
}

// 计时
function time() {
	$('.time').text('00:00:00');
	hour = minute = second = 0;
	timer = setInterval(times, 1000);
}
function times() {
	second = parseInt(second) + 1;
	if (second >= 60) {
		second = 0;
		minute = parseInt(minute) + 1;
	}
	if (minute >= 60) {
		minute = 0;
		hour = parseInt(hour) + 1;
	}
	h = hour < 10 ? '0' + hour : hour;
	m = minute < 10 ? '0' + minute : minute;
	s = second < 10 ? '0' + second : second;
	$('.time').text(h + ':' + m + ':' + s);
}

function onActorState(val, state) {
	console.log(val, state);
	for (i in val) {
		var id = i.split(':')[1].split(']')[0];
		var username = i.split('@')[0].split(':')[1];
		var nickName = val[i]['nick'];
		if (nickName == '#SA') {
			continue;
		}
		var $html = $(
			'<div class="member" id="' +
				username +
				'" data="' +
				i +
				'"><img src="./images/webrtc_menber_head@2x.png"><span>' +
				username +
				'</span>\
                        <div class="tool">\
                            <div class="bigScreen"></div>\
                            <div class="tvoice"></div>\
                            <div class="tvideo"></div>\
                        </div>\
                    </div>',
		);
		var $voice = $(''),
			$video = $(''),
			$bigScr = $('');
		//判断状态
		if (state.enableAudio && !state.enableVideo) {
			$voice = $(
				'<img class="yvoice" src="./images/webrtc_menber_open@2x.png">',
			);
			$video = $(
				'<img class="nvideo" src="./images/webrtc_menber_video_selected@2x.png">',
			);
		} else if (!state.enableAudio && state.enableVideo) {
			$voice = $(
				'<img class="nvoice" src="./images/webrtc_menber_mute@2x.png">',
			);
			$video = $(
				'<img class="yvideo" src="./images/webrtc_menber_video@2x.png">',
			);
		} else if (state.enableAudio && state.enableVideo) {
			//摄像头开启
			$voice = $(
				'<img class="yvoice" src="./images/webrtc_menber_open@2x.png">',
			);
			$video = $(
				'<img class="yvideo" src="./images/webrtc_menber_video@2x.png">',
			);
		} else {
			$voice = $(
				'<img class="nvoice" src="./images/webrtc_menber_mute@2x.png">',
			);
			$video = $(
				'<img class="nvideo" src="./images/webrtc_menber_video_selected@2x.png">',
			);
		}
		//新增初始化bigScreen
		if ($('#iBigSmallActor').val() == '') {
			// var iBig = '[username:'+($("#uid").val())+'@'+(id.split('@')[1])+']';
			$('#iBigSmallActor').val(i);
		} else if (!val.hasOwnProperty($('#iBigSmallActor').val())) {
			$('#iBigSmallActor').val(i);
		}

		if ($('#iMode').val() > 2) {
			$bigScr = $(
				'<img class="bscr opacity" src="./images/webrtc_menber_vscreen@2x.png">',
			);
		} else {
			$bigScr = $(
				'<img class="bscr none" src="./images/webrtc_menber_vscreen@2x.png">',
			);
		}
		if (val[i].subscribe == 1) {
			$bigScr.attr('onclick', 'share_big(' + "'" + i + "'" + ')');
			$video.attr('onclick', 'subscribeSetting(' + "'" + i + "'" + ',0)');
		} else {
			$bigScr.attr('onclick', 'share_big(' + "'" + i + "'" + ')');
			$video = $(
				'<img class="lnvideo" src="./images/webrtc_menber_video_subscribe@2x.png">',
			);
			$video.attr('onclick', 'subscribeSetting(' + "'" + i + "'" + ',1)');
		}

		if (nickName == '#SA') {
			return;
		}
		var actList = $('#actorList').find('.member');
		for (var j = 0; j < actList.length; j++) {
			var id = actList.eq(j).attr('id');
			if (username == id) {
				actList.eq(j).remove();
				break;
			}
		}
		$html.find('.bigScreen').append($bigScr);
		$html.find('.tvoice').append($voice);
		$html.find('.tvideo').append($video);
		$('#actorList').append($html);

		if ($('#iMode').val() > 2 && i == $('#iBigSmallActor').val()) {
			var idd = $('.actor_count').eq(1).attr('id');
			$('#iBigSmallActor').val(idd);
		}
	}
	var len = $('#actorList').find('.member').length;
	// $('.userNum').text(len);
	if (len > 1) {
		$('.wSet').removeClass('no');
	} else {
		$('.wSet').addClass('no');
	}
}

function onActorLeave(val) {
	console.log(val);
	for (i in val) {
		var username = val[i].split('@')[0].split(':')[1];
		$('#' + username).remove();
	}
}

function onConfState(val) {
	console.log(val);
}

function onSelfState(val, state) {
	console.log(val, state);
	var list = $('#actorList').find('.member').eq(0);
	if (list.attr('id') == 'self') {
		list.remove();
	}
	var $html = $(
		'<div class="member" id="self"><img src="./images/webrtc_menber_head@2x.png"><span>' +
			$('#uid').val() +
			' (Yo)</span>\
                    <div class="tool">\
                        <div class="tvoice"></div>\
                        <div class="tvideo"></div>\
                    </div>\
                </div>',
	);
	var $voice = $(''),
		$video = $('');

	//判断状态
	if (state.enableAudio && !state.enableVideo) {
		$voice = yvoice;
		$video = nvideo;
		// $(".mute").stop().hide();
		// $(".nmute").stop().show();
		// $(".video").stop().hide();
		// $(".nvideo").stop().show();
	} else if (!state.enableAudio && state.enableVideo) {
		$voice = nvoice;
		$video = yvideo;
	} else if (state.enableAudio && state.enableVideo) {
		//摄像头开启
		$voice = yvoice;
		$video = yvideo;
	} else {
		$voice = nvoice;
		$video = nvideo;
	}

	$html.find('.tvoice').append($voice);
	$html.find('.tvideo').append($video);
	console.log($voice);
	$('#actorList').prepend($html);
}

function onIminfoChat(val) {
	console.log(val);
}

function onConfChat(val) {
	console.log(val);
}

function onAddStreamPeerMediaStream(id, view) {
	$('#remoteVideo').append(view);

	if ($('#sound').hasClass('sound_open')) {
		openSound();
	} else {
		closeSound();
	}
	sendMessage('@setmergecapture 1');
}

function onAddStreamLocalVideoStream(stream, type) {
	console.log(stream);
	document.getElementById('localVideo').srcObject = stream;
}

function onAddStreamLocalShareStream(id) {
	// console.log(id);
}

function onRemoveStreamLocalShare(id) {
	// console.log(id);
}

function onRemoveStreamLocalVideo(id) {
	// console.log(id);
}

function onRemoveStream(id) {
	console.log('onRemoveStream' + id);
	if (id) {
		$('#' + id).remove();
	}
}

function sendMessage(id) {
	$('#msgWindow').show();
	var uid = $('#' + id).attr('data-uid');
	$('#send').click(function () {
		var message =
			'{"from":"' +
			$('#self').html() +
			'","msg":"' +
			$('#message').val() +
			'"}';
		$('#msgWindow').append(
			'<div>' + $('#self').html() + ':' + $('#message').val() + '</div>',
		);
		sendIm(message, uid);
		$('#message').val('');
	});
}

function show_btn() {
	$('#btn_stack').show();
}
function hide_btn() {
	$('#btn_stack').hide();
}

function fullscreen() {
	var v = $('#remoteVideo').find('video');
	var element = v[0];
	if (element.requestFullScreen) {
		element.requestFullScreen();
	} else if (element.mozRequestFullScreen) {
		element.mozRequestFullScreen();
	} else if (element.webkitRequestFullScreen) {
		element.webkitRequestFullScreen();
	}
}

function subscribeSetting(uri, state) {
	subscribe(uri, state);
	var id = uri.split(':')[1].split(']')[0];
	var obj = $($(document.getElementById(id)));
	if (state == '1') {
		obj.removeClass('camara_close');
		obj.addClass('camara_open');
		obj.attr('data-state', '0');
		obj.attr('src', './images/camara_open.png');
	} else {
		obj.removeClass('camara_open');
		obj.addClass('camara_close');
		obj.attr('data-state', '1');
		obj.attr('src', './images/camara_close.png');
	}
}

function close_Camera() {
	if ($('#mic').hasClass('mic_close')) {
		mute(true, true);
	} else {
		mute(false, true);
	}

	$('.video').stop().hide();
	$('.nvideo').stop().show();
}
function open_Camera() {
	if ($('#mic').hasClass('mic_close')) {
		mute(true, false);
	} else {
		mute(false, false);
	}

	$('.nvideo').stop().hide();
	$('.video').stop().show();
}

function switch_Camera() {
	var front = false;
	if ($('#c_switch').hasClass('c_b')) {
		var front = true;
		$('#c_switch').removeClass('c_b');
		$('#c_switch').addClass('c_a');
	} else {
		$('#c_switch').removeClass('c_a');
		$('#c_switch').addClass('c_b');
	}

	if ($('#mic').hasClass('mic_close')) {
		var constraints = {
			audio: false,
			video: { facingMode: front ? { exact: 'environment' } : 'user' },
		};
	} else {
		var constraints = {
			audio: true,
			video: { facingMode: front ? { exact: 'environment' } : 'user' },
		};
	}

	hangupMeeting();
	$('#remoteVideo').find('video').remove();
	join(constraints);
}

function onOpen() {
	join({ audio: true, video: true });

	$('.sure').stop().hide();
	$('.wait').stop().show();
	$('#connect_conference').hide();
	$('#conference').show();
	$('#online_num').html(getRoomId());
	// $("#actorList").append('<div id="self" class="actor_count" style="margin-bottom:10px"><div style="background:#8BC34A;width:5px;height:5px;border-radius:50%;margin-top:10px;margin-right:8px" class="pull-left"></div><div style="background:#03A9F4;width:5px;height:5px;border-radius:50%;margin-top:10px;margin-right:8px" class="pull-left"></div><div style="width:30px;height:30px;margin-top:-3px;" class="pull-right"><img src="./images/start.png" alt=""></div>ME</div>');
}

// function share_big(obj){
// if(obj.tag == $("#iBigSmallActor").val()){
// console.log('tag');
// return false;
// }else{
// console.log(obj.getAttribute('tag'));
// $("#iBigSmallActor").val(obj.getAttribute('tag'));

// if ($("#toid").val() == "") return trace("invalid toid");
// if (!_jc) return;

// var _mode = $("#iMode").val();
// var _scsMode = $("#iScsMode").val();
// var _bigSmallActor = $("#iBigSmallActor").val();
// /*if($("iBigSmallActor").selectedIndex >= 0)
// _bigSmallActor = $("iBigSmallActor").value;*/

// setMergeMode(_mode,_scsMode,_bigSmallActor);
// }
// }
function share_big(uri) {
	if (uri == $('#iBigSmallActor').val()) {
		console.log('tag');
		return false;
	} else {
		$('#iBigSmallActor').val(uri);

		if ($('#toid').val() == '') return trace('invalid toid');
		if (!_jc) return;

		var _mode = $('#iMode').val();
		var _scsMode = $('#iScsMode').val();
		var _bigSmallActor = $('#iBigSmallActor').val();

		setMergeMode(_mode, _scsMode, _bigSmallActor);
	}
}

function onError(error) {
	var msg =
		typeof error.message == 'string'
			? error.message
			: JSON.parse(error.message);
	if (
		typeof msg == 'string' &&
		msg.indexOf('detail') > -1 &&
		msg.indexOf('msg') > -1
	) {
		msg = JSON.parse(msg);
		if (msg.detail && msg.detail == 'pwd-error') {
			msg = '加入房间密码错误';
		} else if (msg.detail && msg.msg == 'invalid parameter') {
			msg = msg.detail + '含有非法字符';
		} else {
			msg = msg.msg;
		}
	}
	layer.alert(
		msg,
		{
			btn: ['Confirmar'],
		},
		function () {
			layer.closeAll();
		},
	);
	// alert(msg.detail);
}

function close_log() {
	$('#log_img').onclick = $('#log').onclick = open_log;
	$('#debug_div').css('display', 'none');
}
function open_log() {
	$('#log_img').onclick = $('#log').onclick = close_log;
	$('#debug_div').css('display', 'block');
}

function videoSwitch() {
	var $self = $('#video');

	if ($self.hasClass('video_open')) {
		sendMessage('@setmergecapture 0');
		$self.removeClass('video_open').addClass('video_close');
		$('#c_switch').removeAttr('onclick');
		close_Camera();
		closeCamera();

		// 关闭成员列表摄像头
		$('#self .tool .tvideo').empty();
		$('#self .tool .tvideo').append(nvideo);
	} else {
		sendMessage('@setmergecapture 1');
		$self.removeClass('video_close').addClass('video_open');
		$('#c_switch').attr('onclick', 'switch_Camera()');
		open_Camera();
		openCamera();

		// 开启成员列表摄像头
		$('#self .tool .tvideo').empty();
		$('#self .tool .tvideo').append(yvideo);
	}
}

function micSwitch() {
	var $self = $('#mic');

	if ($self.hasClass('mic_open')) {
		$self.removeClass('mic_open').addClass('mic_close');
		$('.nmute').stop().hide();
		$('.mute').stop().show();
		if ($('#video').hasClass('video_close')) {
			mute(true, true);
		} else {
			mute(true, false);
		}
		closeMic();
	} else {
		$self.removeClass('mic_close').addClass('mic_open');
		$('.mute').stop().hide();
		$('.nmute').stop().show();
		if ($('#video').hasClass('video_close')) {
			mute(false, true);
		} else {
			mute(false, false);
		}
		openMic();
	}
}

function closeSound() {
	// var v = $("#remoteVideo").find('video').eq(0);
	// v.attr('muted',true);
	var v = document
		.getElementById('remoteVideo')
		.getElementsByTagName('video');
	v[0].muted = true;
	$('.sound').stop().hide();
	$('.nsound').stop().show();
	// $("#voice").attr('onclick','openVoice()');
}

function openSound() {
	// var v = $("#remoteVideo").find('video').eq(0);
	// v.attr('muted',false);
	var v = document
		.getElementById('remoteVideo')
		.getElementsByTagName('video');
	v[0].muted = false;
	$('.nsound').stop().hide();
	$('.sound').stop().show();
	// $("#voice").attr('onclick','closeVoice()');
}
