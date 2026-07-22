jsh.App[modelid] = new (function(){
  var _this = this;

  this.dbmenuId = 0;

  this.getFormElement = function(){
    return XDom(jsh.xdroot, '.xformcontainer.xelem'+xmodel.class);
  };

  this.oninit = function(xmodel) {
    var xdform = _this.getFormElement();
    XForm.prototype.XExecute('../_funcs/DEV_DB_OBJECTS', { }, function (rslt) { //On success
      if ('_success' in rslt) {
        _this.RenderDBListing(rslt.dbs);
      }
    });
    XDom(xdform, '.db').on('change', function(){
      XExt.navTo(window.location.href.split('?')[0] + '?' + XExt.escapeQuery({ db: XDom(xdform, '.db').value }));
    });
    XDom(xdform, '.runas .admin').on('change', function(){
      _this.renderRunAs();
    });
  };

  this.renderRunAs = function(){
    var xdform = _this.getFormElement();
    var checked = XDom(xdform, '.runas .admin').selectOne().checked;
    if(checked){
      XPage.Disable(xdform.select('.runas .user'));
      XPage.Disable(xdform.select('.runas .password'));
      XDom(xdform, '.runas .user').value = '';
      XDom(xdform, '.runas .password').value = '';
    }
    else {
      XPage.Enable(xdform.select('.runas .user'));
      XPage.Enable(xdform.select('.runas .password'));
    }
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
      xdobj.content.append('<option value="'+db+'">'+db+'</options>');
    }
    if(dbs.length==1) _this.GetObjects(dbs[0]);
    else if(jsh._GET['db']){
      xdobj.value = jsh._GET['db'];
      _this.GetObjects(jsh._GET['db']);
    }
  };

  this.GetObjects = function(dbid){
    XForm.prototype.XExecute('../_funcs/DEV_DB_OBJECTS', { db: dbid }, function (rslt) { //On success
      if ('_success' in rslt) {
        _this.RenderObjects(rslt.objects, rslt.hasAdmin);
      }
    });
  };

  this.RenderObjects = function(objects, hasAdmin){
    var xdform = _this.getFormElement();
    XDom(xdform, '.run').style.display = true;
    XDom(xdform, '.restart_link').style.display = true;
    XDom(xdform, '.rslt').content.clear();
    XDom(xdform, '.rslt_actions').style.display = false;

    var jobj = jform.$find('.listing');
    //Clear any existing content
    xdobj.content.clear();
    //Render objects
    xdobj.content.append(_this.RenderModules(objects));
    //Attach events
    XDom(xdobj, 'a.dbmenu_link').on('click', function(e){ e.preventDefault(); var id = XDom(this).data.id; XDom(xdform, '.dbmenu[data-id='+id+']').style.display = !XDom.isVisible(this); });
    _.each(['view','drop','init','init_data','restructure','sample_data','recreate','recreate_sample'], function(scriptName){
      XDom(xdobj, 'a.dbmenu_'+scriptName).on('click', function(e){ e.preventDefault(); _this.ExecScript('preview', this, scriptName); });
    });
    if(hasAdmin){
      XDom(xdform, '.runas .admin_container').style.display = true;
      XDom(xdform, '.runas .admin').select().forEach(function(el){el.checked = true}); //TODO: determine the necessity of a forEach here
    }
    else {
      XDom(xdform, '.runas .admin_container').style.display = false;
      XDom(xdform, '.runas .admin').select().forEach(function(el){el.checked = false}); //TODO: determine the necessity of a forEach here
    }
    _this.renderRunAs();
  };

  this.RenderModules = function(node){
    var xdlist = XDom(XDom.render('<ul></ul>'));
    for(var moduleName in node){
      if(!node[moduleName] || !node[moduleName].length) continue;
      var xdchild = XDom(XDom.render('<li class="node"></li>'));
      xdchild.data.id = moduleName;
      xdchild.content.append('<span>'+XExt.escapeHTML(moduleName)+'</span>');
      //Children
      var childlist = _this.RenderModuleObjects(moduleName, node[moduleName]);
      if(childlist.length) xdchild.append(childlist);
      xdlist.content.append(xdchild);
    }
    if(!xdlist.children.length) return '';
    return xdlist;
  };

  this.RenderModuleObjects = function(moduleName, dbobjects){
    var xdform = _this.getFormElement();
    var dbid = XDom(xdform, '.db').value;
    var xdlist = XDom(XDom.render('<ul></ul>'));
    var objectTypes = {};
    _.each(dbobjects, function(dbobject){
      if(!dbobject) return;
      var objectType = dbobject.type || 'other';
      if(!(objectType in objectTypes)) objectTypes[objectType] = [];
      objectTypes[objectType].push(dbobject);
    });
    for(var objectType in objectTypes){
      var xdtype = XDom(XDom.render('<li class="node"></li>'));
      xdtype.data.id = objectType;
      xdtype.content.append('<span>'+XExt.escapeHTML(objectType)+'</span>');

      var xdtypelist = XDom(XDom.render('<ul></ul>'));
      _.each(objectTypes[objectType], function(dbobject){
        ++_this.dbmenuId;
        var xdobject = XDom(XDom.render('<li class="node"></li>'));
        xdobject.data.id = dbobject.name;
        xdobject.content.append('<a href="#" class="dbmenu_link" data-id="'+_this.dbmenuId+'">'+XExt.escapeHTML(dbobject.name)+'</a>');
        var dbmenu_html = '<div class="dbmenu" data-id="'+_this.dbmenuId+'" data-name="' + XExt.escapeHTML(dbobject.name) + '" data-module="' + XExt.escapeHTML(moduleName) + '">';
        var actions = {
          'view': 'View',
          'drop': 'Drop',
          'init': 'Init',
          'init_data': 'Init Data',
          'restructure': 'Restructure',
          'sample_data': 'Sample Data',
          'recreate': 'Recreate',
          'recreate_sample': 'Recreate w/Sample Data',
        };
        for(var actionName in actions){
          dbmenu_html += '<a href="#" class="dbmenu_'+XExt.escapeHTML(actionName)+'">'+XExt.escapeHTML(actions[actionName])+'</a>';
        }
        dbmenu_html += '<a href="<%=jsh._BASEURL%><%=model.module_namespace%>Dev/DBSQL?db='+XExt.escapeHTML(dbid)+'&table='+XExt.escapeHTML(dbobject.name)+'" target="_blank" class="dbmenu_select">Select</a>';
        dbmenu_html += '</div>';
        xdobject.content.append(dbmenu_html);
        xdtypelist.content.append(xdobject);
      });
      xdtype.content.append(xdtypelist);

      xdlist.content.append(xdtype);
    }
    if(!xdlist.children.length) return '';
    return xdlist;
  };

  this.ExecScript = function(mode, obj, scriptName){
    var xdform = _this.getFormElement();
    var xdobj = XDom(obj);
    if(mode=='preview'){
      XDom(xdform, '.rslt').content.clear();
      XDom(xdform, '.rslt_actions').style.display = false;
    }

    var xdDBmenu = xdobj.parent('.dbmenu');
    var objectName = xdDBmenu.data.name;
    var moduleName = xdDBmenu.data.module;

    var starttm = Date.now();

    var params = { scriptName: scriptName, objectName: objectName, moduleName: moduleName, mode: mode, db: XDom(xdform, '.db').value };
    if(XDom(xdform ,'.admin').selectOne().checked){
      params.runas_admin = true;
    }
    else {
      var runas_user = XDom(xdform, '.user').value.trim();
      var runas_password = XDom(xdform, '.password').value;
      if(runas_user){
        params.runas_user = runas_user;
        params.runas_password = runas_password;
      }
    }

    XForm.prototype.XExecutePost('../_funcs/DEV_DB_OBJECTS', { data: JSON.stringify(params) }, function (rslt) { //On success
      if ('_success' in rslt) {
        if(mode=='preview'){
          XDom(xdform, '.rslt').content.replace(objectName+' :: '+scriptName+'\r\n-------------------------------\r\n'+rslt.src);
          if(_.includes(['drop','init','init_data','restructure','sample_data','recreate','recreate_sample'], scriptName)){
            var xdRsltActions = XDom(xdform, '.rslt_actions');
            xdRsltActions.style.display = true;
            xdRsltActions.off('click'); //TODO: Resolve missing handler for OFF
            xdRsltActions.on('click', function(){
              _this.ExecScript('run', obj, scriptName);
            });
          }
        }
        else{
          var txt = objectName+' :: '+scriptName+'\r\n-------------------------------\r\n';
          if(rslt._stats){
            _.each(rslt._stats, function(stats){
              _.each(stats.warnings, function(warning){ txt += 'WARNING: '+warning+'\r\n'; });
              _.each(stats.notices, function(notice){ txt += 'NOTICE: '+notice+'\r\n'; });
            });
          }
          var rsltIdx = 0;
          if(rslt.dbrslt) for(var i=0;j<rslt.dbrslt.length;i++){
            if(rslt.dbrslt[i]) for(var j=0;j<rslt.dbrslt[i].length;j++){
              rsltIdx++;
              txt += 'Resultset ' + (rsltIdx).toString() + '\r\n' + '------------------------------------\r\n';
              txt += JSON.stringify(rslt.dbrslt[i][j],null,4) + '\r\n\r\n';
            }
          }
          txt += '\r\nOperation complete';
          var endtm = Date.now();
          txt += '\r\nTime: ' + (endtm-starttm) + 'ms';
          XDom(xdform, '.rslt').content.replace(txt);
        }
      }
    });
  };

})();