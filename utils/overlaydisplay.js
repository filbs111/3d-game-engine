var overlaycanvas;
var overlaycontext;

var overlaydisplay = (function(){

    var geeMeterCentre = [90,100];
    var geeMeterRadiusOneGee = 20;
    var geeMeterMaxGees = 2.5;
    var geeMeterWholeRadius = geeMeterRadiusOneGee*geeMeterMaxGees;

    var geeMeterReading = [0,0];
    var speedMph = 0;

    var speedTextInfo="";

    function setSpeedMph(speed){
        speedMph = speed;
    }

    function clear(){
        overlaycontext.clearRect(0, 0, overlaycanvas.width, overlaycanvas.height);
    }

    function updateSpeedInfo(vel, acc, carMovePerMs, carAccMsPerSec){
        //world scale is metres
        //vel is in metres per millisecond

        var velMag = Math.hypot.apply(null, vel);
        var personSpeeds = movePerMsToVariousSpeedUnits(velMag);

        var carSpeeds = movePerMsToVariousSpeedUnits(Math.abs(carMovePerMs));

        var accMag = Math.hypot.apply(null, acc);
        var accMetresPerSecondSquared = accMag*1_000_000;
        var accGees = accMetresPerSecondSquared/9.81;

        //var carAccMetresPerSecondSquared = carAccMsPerSec*1_000_000;    //LONGITUDINAL ONLY
        var carAccMag = Math.hypot.apply(null, carAccMsPerSec);
        var carAccMetresPerSecondSquared = carAccMag*1_000_000;
        var carAccGees = carAccMetresPerSecondSquared/9.81;

        var carAccGeesVec = carAccMsPerSec.map(xx => xx*1_000_000/9.81);

        setGeeMeter(carAccGeesVec);
        setSpeedMph(carSpeeds.mph);

        speedTextInfo = 
            "speed: " + 
            personSpeeds.metresPerSecond.toFixed(2) + "m/s " + 
            personSpeeds.kph.toFixed(2) + "km/h " +
            personSpeeds.mph.toFixed(2)+"mph ," +
            "acceleration: " +
            accMetresPerSecondSquared.toFixed(2) + "m/s^2 " + 
            accGees.toFixed(2) + "g. " + 
            "car speed: " +
            carSpeeds.mph.toFixed(0) + " mph, " + 
            "car acceleration: " + carAccGees.toFixed(2)  + "g.";
    }

    function drawDisplay(){

        if (guiParams.debug.showFramerate){
            overlaycontext.fillStyle = "rgba(255,255,255,1)";
            overlaycontext.fillText(framerateCalculator.get().toFixed(0),1000,20);
        }

        if (guiParams.debug.showSpeedInfo){
            overlaycontext.fillStyle = "rgba(255,255,255,1)";
            overlaycontext.fillText(speedTextInfo,20,700);
        }

        var steeringAngleIndicatorLen = 20;

        if (guiParams.carMode == "walk"){
            overlaycontext.fillText("RANGE:"+gunToTargetDistanceGlobal.toFixed(1)+"M", 400,400);
            return;
        }

        //gee meter background
        overlaycontext.beginPath()
        overlaycontext.fillStyle = "rgba(0,0,0,0.5)";
        overlaycontext.beginPath();
        overlaycontext.arc(geeMeterCentre[0], geeMeterCentre[1], geeMeterWholeRadius, 0, 2 * Math.PI);
        overlaycontext.fill();
        overlaycontext.beginPath();
        overlaycontext.arc(geeMeterCentre[0], geeMeterCentre[1], geeMeterRadiusOneGee, 0, 2 * Math.PI);
        overlaycontext.fill();
        

        if (guiParams.carMode == "car1"){
            //gee meter
            overlaycontext.fillStyle = "white";
            overlaycontext.fillRect(geeMeterCentre[0] + geeMeterRadiusOneGee*geeMeterReading[0] - 5, geeMeterCentre[1] + geeMeterRadiusOneGee*geeMeterReading[1] - 5, 10,10);

            //steering angle
            var steeringAngleCosSin = [Math.cos(carInfo.steeringAngle), Math.sin(carInfo.steeringAngle)];
            overlaycontext.beginPath();
            overlaycontext.moveTo(200 +steeringAngleIndicatorLen*steeringAngleCosSin[1], 100 -steeringAngleIndicatorLen*steeringAngleCosSin[0]);
            overlaycontext.lineTo(200 -steeringAngleIndicatorLen*steeringAngleCosSin[1], 100 +steeringAngleIndicatorLen*steeringAngleCosSin[0]);
            overlaycontext.stroke();

            //speedo
            var speedMph = -2.236936 * 1000* carInfo.speed;    //m/s to miles per hour
            drawSpeedo(100, 300, 70, -0.6, Math.PI + 1.2, 201, 20, speedMph);
        }

        if (guiParams.carMode == "car2"){
            //gee meter
            overlaycontext.fillStyle = "white";
            var geeMeterReading2 = carInfo2.acceleration.map(xx=>xx/9.81);
            overlaycontext.fillRect(geeMeterCentre[0] + geeMeterRadiusOneGee*geeMeterReading2[0] - 5, geeMeterCentre[1] + geeMeterRadiusOneGee*geeMeterReading2[1] - 5, 10,10);

            overlaycontext.strokeStyle = "black";

            var slipVecFront = carInfo2.slipVecFront;
            var slipVecRear = carInfo2.slipVecRear;
            var velLineScale = 50;
            //velocity of front and back in cra frame WRT ground (not including wheel rotation)
            overlaycontext.beginPath();
            overlaycontext.moveTo(200, 100);
            overlaycontext.lineTo(200 + velLineScale*slipVecFront[0], 100 + velLineScale*slipVecFront[1]);
            overlaycontext.stroke();

            overlaycontext.beginPath();
            overlaycontext.moveTo(200, 150);
            overlaycontext.lineTo(200 + velLineScale*slipVecRear[0], 150 + velLineScale*slipVecRear[1]);
            overlaycontext.stroke();

            //show capping
            //NOTE bodge - capping is done AFTER removing component in direction of tyre.
            overlaycontext.strokeStyle = "green";

            slipVecFrontMultiplierToCap = carInfo2.slipVecFrontMultiplierToCap;
            slipVecRearMultiplierToCap = carInfo2.slipVecRearMultiplierToCap;

            overlaycontext.beginPath();
            overlaycontext.moveTo(200, 100);
            overlaycontext.lineTo(200 + velLineScale*slipVecFrontMultiplierToCap*slipVecFront[0], 100 + velLineScale*slipVecFrontMultiplierToCap*slipVecFront[1]);
            overlaycontext.stroke();

            overlaycontext.beginPath();
            overlaycontext.moveTo(200, 150);
            overlaycontext.lineTo(200 + velLineScale*slipVecRearMultiplierToCap*slipVecRear[0], 150 + velLineScale*slipVecRearMultiplierToCap*slipVecRear[1]);
            overlaycontext.stroke();

            overlaycontext.strokeStyle = "blue";

            //steering angle
            var steeringAngleCosSin2 = [Math.cos(carInfo2.steeringAngle), -Math.sin(carInfo2.steeringAngle)];
            overlaycontext.beginPath();
            overlaycontext.moveTo(200 , 100);
            overlaycontext.lineTo(200 +steeringAngleIndicatorLen*steeringAngleCosSin2[1], 100 -steeringAngleIndicatorLen*steeringAngleCosSin2[0]);
            overlaycontext.stroke();

            //steering angle of rear wheels = 0
            overlaycontext.beginPath();
            overlaycontext.moveTo(200 , 150);
            overlaycontext.lineTo(200, 150 -steeringAngleIndicatorLen);
            overlaycontext.stroke();

            //calculate speed. just take forwards speed. (how is speed displayed in car measured? wheel speed?)
            var speedMph = -2.236936 * carInfo2.velInCarFrame[1];    //m/s to miles per hour

            drawSpeedo(100, 300, 70, -0.6, Math.PI + 1.2, 201, 20, speedMph);
            drawWheelAndPedals(carInfo2.steeringAngle * 10, carInfo2.brakePedal, carInfo2.acceleratorPedal);    //TODO steering wheel ratio depends on speed? sort of assuming this when mapping from input to steered wheels angle anyway.
        }

        if (guiParams.carMode == "car4"){
            
            var wheelDebugDisplayCentres = carInfo4.wheelOffsets.map(xx=> [100+40*xx[0],500+40*xx[2]]);

            //wheel circles with radius proportional to reaction force (showing circle of grip)
            
            for (var ww=0;ww<4;ww++){
                var displayCentre = wheelDebugDisplayCentres[ww];
                var reactionForce = carInfo4.wheelReactionForces[ww];
                var gripCircleRadius = -10*reactionForce;

                overlaycontext.fillStyle = carInfo4.hittingDisplacementLimit[ww] ? "rgba(255,0,0,0.5)" : "rgba(0,0,0,0.5)";
                overlaycontext.beginPath();
                overlaycontext.arc(displayCentre[0], displayCentre[1], gripCircleRadius, 0, 2 * Math.PI);
                overlaycontext.fill();
            }

            //steering angle
            overlaycontext.strokeStyle = "rgba(255,255,255,0.5)";

            for (var ww=0;ww<4;ww++){
                var displayCentre = wheelDebugDisplayCentres[ww];
                var steeringDirectionScaled = carInfo4.steeringDirections[ww].map(xx=>xx*20);

                overlaycontext.beginPath();
                overlaycontext.moveTo(displayCentre[0]-steeringDirectionScaled[0], displayCentre[1]-steeringDirectionScaled[1]);
                overlaycontext.lineTo(displayCentre[0]+steeringDirectionScaled[0], displayCentre[1]+steeringDirectionScaled[1]);
                overlaycontext.stroke();
            }

            //contact patch velocities to check calculation showing in correct direction
            overlaycontext.fillStyle = "rgba(0,0,0,0.5)";   //for text

            for (var ww=0;ww<4;ww++){
                var displayCentre = wheelDebugDisplayCentres[ww];

                var lineDisplacement1 = carInfo4.wheelContactPointInCarFrameVelocities[ww];
                overlaycontext.strokeStyle = "white";
                overlaycontext.beginPath();
                overlaycontext.moveTo(displayCentre[0], displayCentre[1]);
                overlaycontext.lineTo(displayCentre[0]+lineDisplacement1[0], displayCentre[1]+lineDisplacement1[2]);
                overlaycontext.stroke();

                var lineDisplacement2 = carInfo4.patchFreewheelingVelocities[ww];
                overlaycontext.strokeStyle = "cyan";
                overlaycontext.beginPath();
                overlaycontext.moveTo(displayCentre[0], displayCentre[1]);
                overlaycontext.lineTo(displayCentre[0]+lineDisplacement2[0], displayCentre[1]+lineDisplacement2[2]);
                overlaycontext.stroke();

                var lineDisplacement3 = carInfo4.patchFreewheelingVelocities[ww];
                overlaycontext.strokeStyle = "red";
                overlaycontext.beginPath();
                overlaycontext.moveTo(displayCentre[0], displayCentre[1]);
                overlaycontext.lineTo(displayCentre[0]+lineDisplacement3[0], displayCentre[1]+lineDisplacement3[2]);
                overlaycontext.stroke();

                //show roll speed
                overlaycontext.fillText(carInfo4.wheelRollSpeeds[ww].toFixed(2), displayCentre[0], displayCentre[1]);
            }

            //display gees 
            var car4AccMagMetresPerSec = Math.hypot.apply(null, car4MeasuredAcc);
            var car4AccMagGees = car4AccMagMetresPerSec/9.81;

            overlaycontext.fillText(car4AccMagGees.toFixed(2)+"G", 500,500);


            overlaycontext.fillText((amountToTakeOfVelQuatGlobal*100).toFixed(2)+"%", 300,500);


            //show quats used for car4 camera 
            displayTestLine("red",[400,400], [car4QuatTest1[0],car4QuatTest1[2]].map(xx=>xx*50));
            displayTestLine("green",[400,400], [car4QuatTest1[1],car4QuatTest1[3]].map(xx=>xx*50));
            overlaycontext.fillText("velframe", 400,400);

            displayTestLine("red",[500,400], [car4QuatTest2[0],car4QuatTest2[2]].map(xx=>xx*50));
            displayTestLine("green",[500,400], [car4QuatTest2[1],car4QuatTest2[3]].map(xx=>xx*50));

            var totalSpeed = Math.hypot.apply(null, carInfo4.vel);
            var speedMph = 2.236936 * totalSpeed;    //m/s to miles per hour
            drawSpeedo(100, 300, 70, -0.6, Math.PI + 1.2, 201, 20, speedMph);

            function displayTestLine(color, centre, displacement){
                overlaycontext.strokeStyle = color
                overlaycontext.beginPath();
                overlaycontext.moveTo(centre[0], centre[1]);
                overlaycontext.lineTo(centre[0]+displacement[0], centre[1]+displacement[1]);
                overlaycontext.stroke();
            }  
        }
    }


    function setGeeMeter(accVecGees){
        //car z angle something like Math.atan(carMatrix[0], carMatrix[2])
        // car matrix is only rotated about z angle, so can just use XZ components of it. here probably carMatrix[0] = carMatrix[10], carMatrix[2] = -carMatrix[8]
        geeMeterReading = [accVecGees[0]*carMatrix[0] + accVecGees[2]*carMatrix[2], accVecGees[0]*carMatrix[8] + accVecGees[2]*carMatrix[10]];
    }

    function drawSpeedo(xPos, yPos, radius, minAngle, angleRange, maxSpeed, speedIncrement, currentSpeed){
        overlaycontext.strokeStyle = "white";
        overlaycontext.beginPath();
        overlaycontext.arc(xPos, yPos, radius, Math.PI + minAngle, Math.PI + minAngle+angleRange);  //add PI so starts from left and goes clockwise
        overlaycontext.stroke();

        var innerRad = radius*0.9;
        var innerRad2 = radius*0.2;
        var outerRad = radius*1;
        var numberRad = radius*0.75;

        
        //draw radial speed markers
        overlaycontext.strokeStyle = "white";
        overlaycontext.font = "10px Arial";

        for (var speed=0;speed<=maxSpeed; speed+=speedIncrement){
            overlaycontext.beginPath();
            var angle = minAngle + speed*angleRange/maxSpeed;
            var cosSin = [-Math.cos(angle), -Math.sin(angle)];
            
            overlaycontext.moveTo(xPos + cosSin[0]*innerRad, yPos + cosSin[1]*innerRad);
            overlaycontext.lineTo(xPos + cosSin[0]*outerRad, yPos + cosSin[1]*outerRad);
            overlaycontext.stroke();

            //TODO speed numbers
            overlaycontext.fillText(speed.toFixed(0), xPos + cosSin[0]*numberRad - 8, yPos + cosSin[1]*numberRad + 3);
        }

        //show current speed needle
        overlaycontext.strokeStyle = "red";
        overlaycontext.beginPath();
        var angle = minAngle + angleRange*currentSpeed/maxSpeed;
        var cosSin = [-Math.cos(angle), -Math.sin(angle)];
        overlaycontext.moveTo(xPos + cosSin[0]*innerRad2, yPos + cosSin[1]*innerRad2);
        overlaycontext.lineTo(xPos + cosSin[0]*outerRad, yPos + cosSin[1]*outerRad);
        overlaycontext.stroke();

        //print speed
        overlaycontext.font = "15px Arial";
        overlaycontext.fillText(currentSpeed.toFixed(1) + "mph",xPos - 30, yPos + 40);  //TODO dependence on radius
    }

    function drawWheelAndPedals(wheelAng, brake, accelerator){
        //draw wheel
        var wheelX = 100;
        var wheelY = 450;
        var wheelRadOuter = 50;
        var wheelRadInner = 40;

        overlaycontext.fillStyle = "rgba(0,0,0,0.5)";
        overlaycontext.beginPath();
        overlaycontext.arc(wheelX, wheelY, wheelRadOuter, 0, 2 * Math.PI, false);
        overlaycontext.arc(wheelX, wheelY, wheelRadInner, 2 * Math.PI, 0, true);
        overlaycontext.fill();

        var markerArcHalfSize = 0.1;
        var wheelAngDisplayed = - wheelAng - Math.PI/2;

        overlaycontext.fillStyle = "rgba(255,255,0,1)";
        overlaycontext.beginPath();
        overlaycontext.arc(wheelX, wheelY, wheelRadOuter, wheelAngDisplayed - markerArcHalfSize, wheelAngDisplayed + markerArcHalfSize, false);
        overlaycontext.arc(wheelX, wheelY, wheelRadInner, wheelAngDisplayed + markerArcHalfSize, wheelAngDisplayed - markerArcHalfSize, true);
        overlaycontext.fill();

        //draw pedals
        var pedalTopY = 400;
        var pedalBottomY = 500;
        var pedalHeight = pedalBottomY - pedalTopY;
        overlaycontext.fillStyle = "rgba(0,0,0,0.5)";
        overlaycontext.beginPath();
        overlaycontext.rect(170, pedalTopY, 20, pedalHeight);
        overlaycontext.rect(200, pedalTopY, 20, pedalHeight);
        overlaycontext.fill();
        
        overlaycontext.fillStyle = "rgba(255,0,0,1)";
        overlaycontext.beginPath();
        overlaycontext.rect(170, pedalBottomY - pedalHeight*brake, 20, pedalHeight*brake);
        overlaycontext.fill();
    
        overlaycontext.fillStyle = "rgba(0,255,0,1)";
        overlaycontext.beginPath();
        overlaycontext.rect(200, pedalBottomY - pedalHeight*accelerator, 20, pedalHeight*accelerator);
        overlaycontext.fill();
    }


    return {
        clear,
        updateSpeedInfo,
        drawDisplay,
        setGeeMeter
    }
})();