<?php
require_once dirname(__DIR__) . '/_bootstrap.php';

requireMethod('POST');
logoutUser();
jsonSuccess(['loggedOut' => true]);
