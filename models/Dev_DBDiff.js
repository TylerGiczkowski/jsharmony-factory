jsh.App[modelid] = new (function(){
  var _this = this;

  this.getFormElement = function(){
    return XDom(jsh.xdroot, '.xformcontainer.xelem'+xmodel.class);
  };

  this.oninit = function(xmodel) {
    var xdform = _this.getFormElement();
    XForm.prototype.XExecute('../_funcs/DEV_DB_DIFF', { }, function (rslt) { //On success
      if ('_success' in rslt) {
        _this.RenderDBListing(rslt.dbs);
      }
    });
    XDom(xdform, '.db').on('change', function(){
      var db = XDom(xdform, '.db').value;
      var url = window.location.href.split('?')[0];
      XExt.navTo(url + '?' + XExt.escapeQuery({ db: db }));
    });
  };

  this.RenderDBListing = function(dbs){
    var xdform = _this.getFormElement();
    var xdobj = XDom(xdform, '.db');
    if(dbs.length > 1){
      XDom(xdform, '.dbselect').style.display = true;
      xdobj.content.append('<option value="">Please select...</option>');
    }
    else {
      XDom(xdform, '.dbselect').style.display = false;
      xdobj.content.clear();
    }
    for(var i=0;i<dbs.length;i++){
      var db = dbs[i];
      xdobj.content.append('<option value="'+db+'">'+db+'</option>');
    }
    if(dbs.length==1) _this.GetModules(dbs[0]);
    else if(jsh._GET['db']){
      jobj.val(jsh._GET['db']);
      _this.GetModules(jsh._GET['db']);
    }
  };

  this.GetModules = function(dbid){
    XForm.prototype.XExecute('../_funcs/DEV_DB_DIFF', { db: dbid }, function (rslt) { //On success
      if ('_success' in rslt) {
        _this.RenderModules(rslt.modules);
        if(jsh._GET['moduleName']) _this.ExecDiff(jsh._GET['moduleName']);
      }
    });
  };

  this.RenderModules = function(modules){
    var xdform = _this.getFormElement();
    XDom(xdform, '.run').style.display = true;
    XDom(xdform, '.rslt').content.clear();

    //--------------------

    var xdobj = XDom(xdform, '.listing');
    //Clear any existing content
    xdobj.content.clear();
    //Render modules tree
    xdobj.content.append(_this.RenderModulesNode(modules));
    //Attach events
    XDom(xdobj, 'a.generate').on('click', function(e){
      e.preventDefault();
      var moduleName = XDom(this).parent().parent('li').data.id;
      var url = window.location.href.split('?')[0];
      XExt.navTo(url + '?' + XExt.escapeQuery({ db: XDom(xdform, '.db').value, moduleName: moduleName }));
    });
  };

  this.RenderModulesNode = function(node){
    var xdlist = XDom(XDom.render('<ul></ul>'));
    for(var i=0;i<node.length;i++){
      var childname = node[i];
      //Generate node
      var xdchild = XDom(XDom.render('<li class="node"></li>'));
      xdchild.data.id = childname;
      //Link to run script
      var xdchildlink = XDom(XDom.render('<a class="generate"></a>'));
      xdchildlink.content.replace(childname);
      xdchildlink.selectOne().href = '#';
      xdchild.content.append(xdchildlink);
      //Add node to list
      xdlist.content.append(xdchild);
    }
    if(!xdlist.children.length) return '';
    return xdlist;
  };

  this.ExecDiff = function(moduleName, mode){
    var xdform = _this.getFormElement();
    XDom(xdform, '.rslt').content.clear();

    var params = { moduleName: moduleName, db: XDom(xdform, '.db').value };
    var runas_user = XDom(xdform, '.user').value.trim();
    var runas_password = XDom(xdform, '.password').value;
    if(runas_user){
      params.runas_user = runas_user;
      params.runas_password = runas_password;
    }

    XForm.prototype.XExecutePost('../_funcs/DEV_DB_DIFF', { data: JSON.stringify(params) }, function (rslt) { //On success
      if ('_success' in rslt) {
        XDom(xdform, '.rslt').content.replace(params.moduleName+'\r\n-------------------------------\r\n'+rslt.src);
      }
    });
  };

})();