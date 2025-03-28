$.validator.addMethod('keyword_normal', function (value, element,param) {
    var reg = new RegExp(/^[A-Za-z0-9_\u4E00-\u9FA5]+/);
    if (!reg.test(value)){
        return false;
    }else{
        if(value.indexOf('-')>-1) return false;
    }
    return true;
});

$.validator.addMethod('keyword_en_num', function (value, element,param) {
    var reg = new RegExp(/^[A-Za-z0-9_-]+/);
    if (!reg.test(value)) return false;
    return true;
});
$.validator.addMethod('keyword_max_num', function (value, element,param) {
    if (value.length>10) return false;
    return true;
});


$().ready(function () {
    $("#connect_conference").validate({
        rules: {
            uid: {
                // keyword_max_num: true,
                keyword_en_num: true,
                required: true,
                minlength: 1,
                maxlength: 10
            },
            roomid: {
                keyword_normal: true,
                required: true,
                minlength: 1,
                maxlength: 10
            },
            confPwd: {
                maxlength: 16
            },
        },
        messages: {
            uid: {
                required: "请填写用户名",
                keyword_en_num: "用户名支持英文、数字和_-",
                // keyword_max_num: "用户名不可大于10个字符",
            },
            roomid: {
                required: "请填写房间名",
                keyword_normal: "房间名支持中文、英文、数字和_"
            }
        },
        debug:true      //表单不提交
    })
});