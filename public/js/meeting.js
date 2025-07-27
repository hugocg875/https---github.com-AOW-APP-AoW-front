var hour, minute, second, timer;
var yvoice =
	'<img class="yvoice" onclick="micSwitch();" src="../images/meeting/webrtc_menber_open@2x.png">';
var nvoice =
	'<img class="nvoice" onclick="micSwitch();" src="../images/meeting/webrtc_menber_mute@2x.png">';
var nvideo =
	'<img class="nvideo" onclick="videoSwitch();" src="../images/meeting/webrtc_menber_video_selected@2x.png">';
var yvideo =
	'<img class="yvideo" onclick="videoSwitch();" src="../images/meeting/webrtc_menber_video@2x.png">';
var sd = 0,
	http_st = 0,
	icestate = '',
	offlineNum = 0; //断网重连
var devices = {};
var APPKEY_config = '36731340dcf305c7c5234096';

$(function () {
	var clarity = '360P',
		bcolor = '#000000',
		shareTag = '',
		mouseTimer,
		bottom = $('.bottom');

	//底部操作显示隐藏

	console.log('meeting.js mounted. Datos en localStorage:');
	console.log('meetUsername:', localStorage.getItem('meetUsername'));
	console.log('meetRoomId:', localStorage.getItem('meetRoomId'));
	console.log('meetNickName:', localStorage.getItem('meetNickName'));
	console.log('meetTag:', localStorage.getItem('meetTag'));
	console.log('meetPassword:', localStorage.getItem('meetPassword'));
	console.log('meetWatchId:', localStorage.getItem('meetWatchId'));
	window.onmousemove = function () {
		clearTimeout(mouseTimer);
		if (!bottom.hasClass('active')) {
			bottom.addClass('active'); // 移动时
		}
		mouseTimer = setTimeout(function () {
			if (bottom.hasClass('active')) {
				bottom.removeClass('active'); // 静止后
			}
		}, 3000);
	};

	//会议连接按钮点击，连接会议
	$('#connect').click(function () {
		const meetUsername = localStorage.getItem('meetUsername');
		const meetRoomId = localStorage.getItem('meetRoomId');
		const meetNickName = localStorage.getItem('meetNickName');
		const meetTag = localStorage.getItem('meetTag');
		const meetPassword = localStorage.getItem('meetPassword');
		const meetWatchId = localStorage.getItem('meetWatchId');

		const meetParams = {
			meetUsername,
			meetRoomId,
			meetNickName,
			meetTag,
			meetPassword,
			meetWatchId,
		};

		connect_btn(meetParams);
	});
	//麦克风按钮点击，开启或关闭麦克风
	$('#mic,#mic_top').click(function () {
		console.log(devices);
		micSwitch();
	});
	// 视频按钮点击，开启或关闭
	$('#video,#video_top').click(function () {
		videoSwitch();
	});

	$('.topRome').mouseover(function () {
		$(this).parent().addClass('active');
	});
	$('.topFunction').mouseleave(function () {
		$(this).parent().removeClass('active');
		$('.hosList').stop().hide();
	});

	$('#disconnect,#disconnect_top').click(function () {
		const watchImei = localStorage.getItem('meetWatchImei');
		discon();
		offlineNum = 0;
		fetch(
			`https://api-developers.angelsonwatch.com/watch/socket/videocall/cancel-request/${watchImei}`,
			{ method: 'POST' },
		)
			.then(() => {
				// Recupera la ruta previa
				const prevPath = localStorage.getItem('aow_prev_path');
				if (prevPath) {
					window.location.href = prevPath;
					localStorage.removeItem('aow_prev_path');
				} else {
					window.location.href = '/';
				}
			})
			.catch(error => {
				console.error('Excepción del catch', error);
				window.location.href = '/';
			});
	});

	$('#share').click(function () {
		var $self = $(this);
		//var shareuri = "[username:" + $("#uid").val() + "sample.cloud.justalk.com]";
		if ($self.hasClass('share_close')) {
			// $("#shareModal").modal("show");
			if ($('.nshare').is(':visible')) {
				try {
					shareScreen();
				} catch (error) {
					console.log(error);
					localStorage.removeItem('shareHoster');
					alert('浏览器不支持屏幕共享');
				}
			}
		} else {
			layer.msg('屏幕共享已达上限');
		}
	});
	$('#share_top').click(function () {
		closeShareScreen();
		$('.top').stop().hide();
		$('.header').stop().show();
		$('.bottom').stop().show();
	});
	// $(".shareChoose").click(function(){
	//     var $self=$(this);
	//     $self.addClass('active').siblings().removeClass('active');
	//     shareTag=$self.attr('tag');
	// });
	// $("#shareModal .bsure").click(function(){
	//     shareTag=shareTag?shareTag:1;
	//     if(shareTag==1){
	//         if ($(".nshare").is(':visible')){
	//             shareScreen();
	//             $(".header").stop().hide();
	//             $("#share").removeClass("share_close").addClass("share_open");
	//             $(".bottom").stop().hide();
	//             $(".top").stop().show();
	//             $("#shareModal").modal("hide");
	//             // var txt={"cmd":"onconfchat", "val":{"from":localStorage.toid, "text":"hoster"}};
	//             // _jc.send(txt, localStorage.toid);
	//             var member=$(".othersM");
	//             var mess = JSON.stringify({hoster: "hoster",MtcConfNumberKey: localStorage.confNum});
	//             for(var i=0;i<member.length;i++){
	//                 var uid=member.eq(i).attr("data");
	//                 sendIm(mess, uid);
	//             }
	//         }else {
	//             // closeShareScreen();
	//             // $(".sshare").stop().hide();
	//             // $(".nshare").stop().show();
	//         }
	//     }
	// });

	$('.vdSet').click(function () {
		$('#resolutionModal').modal('show');
	});
	$('.resolution').click(function () {
		var $self = $(this);
		$self.addClass('active').siblings().removeClass('active');
		clarity = $self.text();
	});
	$('#resolutionModal .bsure').click(function () {
		$('#resolution').val($('.resolution.active').attr('tag'));
		$('#resolutionModal').modal('hide');
		modifyResolution(clarity, $('#iBigSmallActor').val());
	});
	$('.claCancel').click(function () {
		var val = $('#resolution').val();
		$('.resolution')
			.eq(val - 1)
			.addClass('active')
			.siblings()
			.removeClass('active');
	});

	$('.iMode').click(function () {
		var _index = $(this).index();
		$(this).addClass('active').siblings().removeClass('active');
		$('#iMode').val($(this).attr('tag')); // 记录没有屏幕共享时候的屏幕状态，这是属于个人的
		$('.free_mode').find('.modeImg').stop().hide();
		$('.free_mode').find('.modeImg').eq(_index).stop().show();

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
			var _src = '../images/meeting/webrtc_menber_vscreen@2x.png',
				_srcno = '../images/meeting/webrtc_menber_vscreen_no.png';
			$('#actorList').find('.bscr').eq(0).attr('src', _src);
			// $("#actorList").find(".bscr").eq(1).attr('src',_src);
			$('.bscr').click(function () {
				var $self = $(this),
					par = $self.parents('.member');
				$self.attr('src', _src);
				par.siblings().find('.bscr').attr('src', _srcno);
			});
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

		var _mode = $('#iMode').val();
		var _scsMode = $('#iScsMode').val();
		var _bigSmallActor = $('#iBigSmallActor').val();
		setMergeMode(_mode, _scsMode, _bigSmallActor);
	});

	$('.iScsMode').click(function () {
		var $self = $(this),
			par = $self.parent(),
			ms_mode = par.prev();
		var _index = $self.index();
		par.find('.iScsMode').removeClass('active');
		$(this).addClass('active');
		$('#iScsMode').val($(this).attr('tag'));
		ms_mode.find('.shareImg').stop().hide();
		ms_mode.find('.shareImg').eq(_index).stop().show();
		// var _mode = $("#iMode").val();
		// var _scsMode = $("#iScsMode").val();
		// var _bigSmallActor = $("#iBigSmallActor").val();
		console.log($(this).attr('tag'));
		let tag = $(this).attr('tag');
		// var _bigSmallActor = $("#iBigSmallActor").val();
		var _bigSmallActor = `[username:${localStorage.username}@sample.cloud.justalk.com]`;
		share_open($(this).attr('tag'), 1, _bigSmallActor);
		sendtext(
			JSON.stringify({
				shareModel: $(this).attr('tag'),
			}),
		);
	});
	$('.moreSet').click(function () {
		$(this).find('ul').toggle();
	});
	$('.vbSet').click(function () {
		$('#colorsModal').modal('show');
	});
	$('.tcolor').click(function () {
		var $self = $(this);
		$self.addClass('active').siblings().removeClass('active');
		bcolor = $self.attr('data');
	});
	$('#colorsModal .bsure').click(function () {
		$('#colorsModal').modal('hide');
		$('.inner').css('background', bcolor);
	});
	$('.user').click(function () {
		$('#memberModal').modal('show');
	});

	$('.tgrey').click(function () {
		var $self = $(this),
			$ul = $self.find('ul');
		if ($self.hasClass('no')) {
			return;
		}
		if ($ul.css('display') == 'none') {
			$ul.show();
		} else {
			$ul.hide();
		}
		$('.moreSet').find('ul').hide();
	});

	$('#sendmsg').click(function () {
		var txt = $('#message').val();
		sendMessage(txt);
	});

	// 监听设备拔插事件
	navigator.mediaDevices.ondevicechange = function () {
		let currentDevices = {};
		navigator.mediaDevices.enumerateDevices().then(function (items) {
			items.forEach(function (item) {
				currentDevices[item.kind] = {
					deviceId: item.deviceId,
					label: item.label,
				};
			});

			// 部分浏览器会出现多次弹窗
			if (devices != currentDevices) {
				// 如果拔掉摄像头或者笔记本合盖打开，调用该事件
				if (currentDevices.videoinput === undefined) {
					deviceDisabled();
				}

				devices = currentDevices;
			}
		});
	};
});

function connect() {
	const meetUsername = localStorage.getItem('meetUsername');
	const meetRoomId = localStorage.getItem('meetRoomId');
	const meetNickName = localStorage.getItem('meetNickName');
	const meetTag = localStorage.getItem('meetTag');
	const meetPassword = localStorage.getItem('meetPassword');
	const meetWatchId = localStorage.getItem('meetWatchId');

	const meetParams = {
		meetUsername,
		meetRoomId,
		meetNickName,
		meetTag,
		meetPassword,
		meetWatchId,
	};

	connect_btn(meetParams);
}

function connect_btn(meetParams) {
	$('.top').stop().hide();
	$('.header').stop().show();
	$('.bottom').stop().show();
	$('.sure').stop().hide();
	$('.wait').stop().show();
	var obj = {};
	obj.username = meetParams.meetUsername; //$('#uid').val();
	obj.roomId = meetParams.meetRoomId; //$('#roomid').val();
	obj.nickName = meetParams.meetNickName; //$('#uid').val();
	obj.password = meetParams.meetPassword; //'123456';
	obj.confPwd = meetParams.meetPassword; //'123456';
	obj.appKey = APPKEY_config;
	obj.mediaType = '1';
	obj.url = $('#url').val();
	console.log('🚀🚀🚀🚀🚀🚀 ~ connect_btn ~ obj:', obj);

	var login_checked = $('#connect_conference').validate();
	var ua = navigator.userAgent.toLowerCase(); //浏览器判断
	//初始化按钮菜单
	$('.mute').stop().hide();
	$('.voice').stop().show();
	$('.nvideo').stop().hide();
	$('.video').stop().show();
	$('.mshare').stop().hide();
	$('.usshare').stop().hide();
	$('.free').stop().show();
	$('.nshare').stop().show();
	$('#share').removeClass('share_open').addClass('share_close');
	$('#resolution').val(3);
	$('.resolution').eq(2).addClass('active').siblings().removeClass('active');
	if (login_checked.form()) {
		createMeeting(obj);
		time();
	} else {
		$('.sure').stop().show();
		$('.wait').stop().hide();
	}
	// if (ua.indexOf("safari") > -1 && ua.indexOf("chrome") == -1){
	//     $("#share_top").stop().show();
	// }else{
	//     $("#share_top").stop().hide();
	// }

	window.onbeforeunload = function () {
		const meetingKeys = [
			'meetUsername',
			'meetRoomId',
			'meetNickName',
			'meetTag',
			'meetPassword',
			'meetWatchId',
			'meetWatchImei',
			'meetEmergencyButtonId',
			'meetEmergencyButtonImei',
			'aow_prev_path',
		];
		meetingKeys.forEach(k => localStorage.removeItem(k));
	};
	
	$('#remoteVideo').bind('contextmenu', function () {
		//取消右键事件
		return false;
	});
}

// function connect_again() {
// var obj = {};
// obj.username = $("#uid").val();
// obj.roomId = $("#roomid").val();
// obj.nickName = $("#uid").val();
// obj.password = '123456';
// obj.confPwd = $("#confPwd").val()!='' ? $("#confPwd").val() : '123456';
// obj.appKey = APPKEY_config;
// obj.mediaType = "1";
// obj.url = $("#url").val();
// var login_checked = $("#connect_conference").validate();
// var ua = navigator.userAgent.toLowerCase();//浏览器判断
// //初始化按钮菜单
// $(".mute").stop().hide();
// $(".voice").stop().show();
// $(".nvideo").stop().hide();
// $(".video").stop().show();
// $(".mshare").stop().hide();
// $(".usshare").stop().hide();
// $(".free").stop().show();
// $(".nshare").stop().show();
// $("#share").removeClass("share_open").addClass("share_close");
// $("#resolution").val(3);
// $(".resolution").eq(2).addClass('active').siblings().removeClass('active');
// if (login_checked.form()) {
// createMeeting(obj);
// time();
// } else {
// $(".sure").stop().show();
// $(".wait").stop().hide();
// }
// if (ua.indexOf("safari") > -1 && ua.indexOf("chrome") == -1){
// $("#share_top").stop().show();
// }else{
// $("#share_top").stop().hide();
// }

// window.onbeforeunload = function(event){
// localStorage.clear();
// }
// $("#remoteVideo").bind("contextmenu",function(){//取消右键事件
// return false;});
// }

function discon() {
	$('.nclose').stop().hide();
	$('.sclose').stop().show();
	hangupMeeting();
	disconnect();
	$('#actorList').empty();
	$('#remoteVideo').find('video').remove();
	// document.getElementById('localVideo').srcObject = {};
	$('.wait').stop().hide();
	$('.sure').stop().show();
}

// 计时
function time() {
	$('.talkTime').text('00:00:00');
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
	var h = hour < 10 ? '0' + hour : hour;
	var m = minute < 10 ? '0' + minute : minute;
	var s = second < 10 ? '0' + second : second;
	$('.talkTime').text(h + ':' + m + ':' + s);
}

function onActorState(val, state) {
	console.log(val, state);

	for (i in val) {
		var id = i.split(':')[1].split(']')[0];
		console.log(id, i);
		// var uid=i.split(':')[1];
		var username = i.split('@')[0].split(':')[1];
		var nickName = val[i]['nick'];
		if (nickName == '#SA') {
			continue;
		}
		var $html = $(
			'<div class="member othersM" id="' +
				username +
				'" data="' +
				i +
				'"><img src="../images/meeting/webrtc_menber_head@2x.png"><span>' +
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
				'<img class="yvoice" src="../images/meeting/webrtc_menber_open@2x.png">',
			);
			$video = $(
				'<img class="nvideo" src="../images/meeting/webrtc_menber_video_selected@2x.png">',
			);
		} else if (!state.enableAudio && state.enableVideo) {
			$voice = $(
				'<img class="nvoice" src="../images/meeting/webrtc_menber_mute@2x.png">',
			);
			$video = $(
				'<img class="yvideo" src="../images/meeting/webrtc_menber_video@2x.png">',
			);
		} else if (state.enableAudio && state.enableVideo) {
			//摄像头开启
			$voice = $(
				'<img class="yvoice" src="../images/meeting/webrtc_menber_open@2x.png">',
			);
			$video = $(
				'<img class="yvideo" src="../images/meeting/webrtc_menber_video@2x.png">',
			);
		} else {
			$voice = $(
				'<img class="nvoice" src="../images/meeting/webrtc_menber_mute@2x.png">',
			);
			$video = $(
				'<img class="nvideo" src="../images/meeting/webrtc_menber_video_selected@2x.png">',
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
				'<img class="bscr" src="../images/meeting/webrtc_menber_vscreen_no.png">',
			);
		} else {
			$bigScr = $(
				'<img class="bscr none" src="../images/meeting/webrtc_menber_vscreen_no.png">',
			);
		}
		if (val[i].subscribe == 1) {
			$bigScr.attr('onclick', 'share_big(' + "'" + i + "'" + ')');
			$html.find('.tvideo').attr({
				id: id,
				'data-state': 0,
				onclick:
					'subscribeSetting(' +
					"'" +
					i +
					"'" +
					',$(this).attr(' +
					"'" +
					'data-state' +
					"'" +
					'))',
			});
		} else {
			$bigScr.attr('onclick', 'share_big(' + "'" + i + "'" + ')');
			$video = $(
				'<img class="lnvideo" src="../images/meeting/webrtc_menber_video_subscribe@2x.png">',
			);
			$html.find('.tvideo').attr({
				id: id,
				'data-state': 1,
				onclick:
					'subscribeSetting(' +
					"'" +
					i +
					"'" +
					',$(this).attr(' +
					"'" +
					'data-state' +
					"'" +
					'))',
			});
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
			var idd = $('.member').eq(0).attr('id');
			$('#iBigSmallActor').val(idd);
		}

		// 如果此时本端在共享屏幕则给对端发送
		if (localStorage.getItem('shareHoster') == 1) {
			var mess = JSON.stringify({
				hoster: 'hoster',
				MtcConfNumberKey: localStorage.confNum,
			});
			sendIm(mess, i);
		}
	}
	var len = $('#actorList').find('.member').length;
	$('.usersNum').text(len);
	if (len > 1) {
		$('.first').attr('src', '../images/meeting/webrtc_fp_zy@2x.png');
		$('.free').removeClass('no');
	} else {
		$('.first').attr('src', '../images/meeting/webrtc_fp_unzy@2x.png');
		$('.free').addClass('no');
	}
}

function onActorLeave(val) {
	console.log(val);
	for (i in val) {
		var username = val[i].split('@')[0].split(':')[1];
		$('#' + username).remove();
	}
	var len = $('#actorList').find('.member').length;
	$('.usersNum').text(len);
	if (len > 1) {
		$('.first').attr('src', '../images/meeting/webrtc_fp_zy@2x.png');
		$('.free').removeClass('no');
	} else {
		$('.first').attr('src', '../images/meeting/webrtc_fp_unzy@2x.png');
		$('.free').addClass('no');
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
		'<div class="member" id="self" data=""><img src="../images/meeting/webrtc_menber_head@2x.png"><span>' +
			$('#uid').val() +
			' (Yo)</span>\
                    <div class="tool">\
                        <div class="bigScreen"></div>\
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
		// $(".voice").stop().show();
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
	// var $bigScr=$('<img class="bscr none" src="./images/webrtc_menber_vscreen_no.png">');
	// var i='[username:' + val['nick'] + '@sample.cloud.justalk.com]';
	// $bigScr.attr("onclick",'share_big('+ "'" + i + "'" +')');
	// $html.find(".bigScreen").append($bigScr);
	$html.find('.tvoice').append($voice);
	$html.find('.tvideo').append($video);
	$('#actorList').prepend($html);
}

function onIminfoChat(val) {
	console.log(val);
}
function onConfChat(val) {
	let text;
	if (val.text) text = JSON.parse(val.text);
	if (text.shareModel) {
		/* 
            // 用于屏幕共享者设置屏幕状态，现在没用但是不要删
            // 1 纯共享,3 讲台模式,4 主持人
            // @setmergemode_i 1 1 [username:actor@sample.cloud.justalk.com]  纯共享
            // @setmergemode_i 1 3 [username:actor@sample.cloud.justalk.com]  讲台模式
            // @setmergemode_i 1 4 [username:actor@sample.cloud.justalk.com]  主持人模式
            // if (text.shareModel == 1)
            //     share_open(1, text.shareModel, val.from)
            // else if (text.shareModel == 3)
            //     share_open(12, text.shareModel, val.from)
            // else if (text.shareModel == 4) {
            //     share_open(5, text.shareModel, val.from)
            // }
        */
	}
}

function onAddStreamPeerMediaStream(id, view) {
    // Limpia el anterior
    $('#remoteVideo').empty();

    // Compatibilidad: view puede ser <video> o un MediaStream
    let videoElem;
    if (view instanceof MediaStream) {
        videoElem = document.createElement('video');
        videoElem.autoplay = true;
        videoElem.playsInline = true;
        videoElem.setAttribute('playsinline', true);
        videoElem.muted = false;
        videoElem.srcObject = view;
    } else if (view.tagName && view.tagName.toLowerCase() === 'video') {
        videoElem = view;
        videoElem.autoplay = true;
        videoElem.playsInline = true;
        videoElem.setAttribute('playsinline', true);
        videoElem.muted = false;
    } else {
        // fallback por si acaso
        videoElem = document.createElement('video');
        videoElem.autoplay = true;
        videoElem.playsInline = true;
        videoElem.setAttribute('playsinline', true);
        videoElem.muted = false;
        if (view.srcObject) {
            videoElem.srcObject = view.srcObject;
        }
    }

    // Añade el vídeo y fuerza a pintar
    $('#remoteVideo').append(videoElem);

    // Fuerza play por si acaso (iOS)
    videoElem.play().catch(() => {});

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

// function sendMessage(id) {
//     $("#msgWindow").show();
//     var uid = $("#"+id).attr('data-uid');
//     $("#send").click(function () {
//         var message = "{\"from\":\""+$("#self").html()+"\",\"msg\":\""+$("#message").val()+"\"}";
//         $("#msgWindow").append('<div>'+$("#self").html()+':'+$("#message").val()+'</div>');
//         sendIm(message,uid);
//         $("#message").val('');
//     });
// }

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
	v.removeAttr('controls');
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

function closeVoice() {
	// var v = $("#remoteVideo").find('video').eq(0);
	// v.attr('muted',true);
	var v = document
		.getElementById('remoteVideo')
		.getElementsByTagName('video');
	v[0].muted = true;
	console.log(v);
	$('.voice').stop().hide();
	$('.mute').stop().show();
	$('#voice').attr('onclick', 'openVoice()');
	// console.log(devices);
}
function openVoice() {
	// var v = $("#remoteVideo").find('video').eq(0);
	// v.attr('muted',false);
	var v = document
		.getElementById('remoteVideo')
		.getElementsByTagName('video');
	v[0].muted = false;
	console.log(v);
	$('.mute').stop().hide();
	$('.voice').stop().show();
	$('#voice').attr('onclick', 'closeVoice()');
}

function onOpen() {
	join({ audio: true, video: true });
	$('.sure').stop().hide();
	$('.wait').stop().show();
	$('#connect_conference').hide();
	$('#conference').show();
	$('.roomNum').text(getRoomId());
	// $("#actorList").append('<div class="member" id="self">\
	//                             <img src="./images/webrtc_menber_head@2x.png"><span>'+$("#uid").val()+'(我)</span>\
	//                             <div class="tool">\
	//                                 <div class="tvoice">\
	//                                     <img class="tv2" src="./images/webrtc_menber_open@2x.png">\
	//                                 </div>\
	//                                 <div class="tvideo">\
	//                                     <img class="tv1" src="./images/webrtc_menber_video_selected@2x.png">\
	//                                 </div>\
	//                             </div>\
	//                         </div>');
}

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
	console.log(error, typeof error.message);
	// var msg = JSON.parse(error.message);
	// alert(error.message);
	$('.wait').stop().hide();
	$('.sure').stop().show();
	var msg =
		typeof error.message == 'string'
			? error.message
			: JSON.parse(error.message);
	if (msg.search('video') != -1 && msg.search('source') != -1)
		msg = '房间加入失败，视频设备无法启用或已被占用';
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
}

function close_log() {
	$('#log_img').onclick = $('#log').onclick = open_log;
	$('#debug_div').css('display', 'none');
}
function open_log() {
	$('#log_img').onclick = $('#log').onclick = close_log;
	$('#debug_div').css('display', 'block');
}

function micSwitch() {
	var $self = $('#mic,#mic_top');

	if ($self.hasClass('mic_open')) {
		$('.mic').removeClass('mic_open').addClass('mic_close');
		$('.voice').stop().hide();
		$('.mute').stop().show();
		if ($('#video').hasClass('video_close')) {
			mute(true, true);
		} else {
			mute(true, false);
		}
		closeMic();
	} else {
		$('.mic').removeClass('mic_close').addClass('mic_open');
		$('.mute').stop().hide();
		$('.voice').stop().show();
		if ($('#video').hasClass('video_close')) {
			mute(false, true);
		} else {
			mute(false, false);
		}
		openMic();
	}
}

function videoSwitch() {
	var $self = $('#video,#video_top');

	if ($self.hasClass('video_open')) {
		if ($('#mic').hasClass('mic_close')) {
			mute(true, true);
		} else {
			mute(false, true);
		}
		$('.videos').removeClass('video_open').addClass('video_close');
		$('.video').stop().hide();
		$('.nvideo').stop().show();
		closeCamera();

		// 关闭成员列表摄像头
		$('#self .tool .tvideo').empty();
		$('#self .tool .tvideo').append(nvideo);
		closeCamera();
	} else {
		if ($('#mic').hasClass('mic_close')) {
			mute(true, false);
		} else {
			mute(false, false);
		}
		$('.videos').removeClass('video_close').addClass('video_open');
		$('.nvideo').stop().hide();
		$('.video').stop().show();
		openCamera();

		// 开启成员列表摄像头
		$('#self .tool .tvideo').empty();
		$('#self .tool .tvideo').append(yvideo);
	}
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

// 判断是否进入房间
function isLogin() {
	if ($('#connect_conference').css('display') == 'none') {
		return true;
	}

	return false;
}
