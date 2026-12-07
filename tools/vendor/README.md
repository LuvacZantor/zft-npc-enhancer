# Build-only CSS parser

The four Python modules in tinycss2/ are unchanged sources from Kozea/tinycss2
v1.4.0, commit c35b34eff0c374d4e1fd2fc4891aa52951be32c9. Its BSD license
is preserved in LICENSE.tinycss2. The local __init__.py exposes only the parser
subset needed by this build; byte decoding, color parsing and other APIs are not
included. Its webencodings dependency is included below; no pip installation is
needed. None of these files is loaded by Foundry.

Upstream: https://github.com/Kozea/tinycss2/tree/c35b34eff0c374d4e1fd2fc4891aa52951be32c9

webencodings/ contains unchanged modules from gsnedders/python-webencodings
v0.5.1, commit fa2cb5d75ab41e63ace691bc0825d3432ba7d694. Its BSD license is
preserved in LICENSE.webencodings. tinycss2 uses its ASCII case normalization.
