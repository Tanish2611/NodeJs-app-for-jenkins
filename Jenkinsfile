pipeline {
    agent any

    environment {
        DOCKER_REGISTRY = "docker.io"
        DOCKER_IMAGE = "21700307/be-sample"
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Install & Test (Node 16 via DinD)') {
            steps {
                sh '''
                  set -eux
                  tar -C "$WORKSPACE" -cz . \
                  | docker run --rm -i node:16 sh -lc '
                      set -eux
                      mkdir -p /app
                      tar -xz -C /app
                      cd /app

                      node -v && npm -v

                      npm install --save
                      npm install --save-dev jest jest-junit

                      JEST_JUNIT_OUTPUT=junit.xml \
                      npx jest --ci --reporters=default --reporters=jest-junit || true

                      echo "__JUNIT_START__"
                      cat junit.xml || true
                      echo "__JUNIT_END__"
                    ' \
                  | tee test-output.log \
                  | awk "/__JUNIT_START__/{flag=1;next} /__JUNIT_END__/{flag=0} flag{print}" > junit.xml

                  test -s junit.xml && echo "JUnit report captured" || (echo "JUnit report missing" && exit 1)
                '''
            }
            post {
                always {
                    junit 'junit.xml'
                    archiveArtifacts artifacts: 'test-output.log', allowEmptyArchive: true
                }
            }
        }

        stage('Security Scan (OWASP Dependency-Check)') {
            steps {
                sh '''
                  set -eux
                  mkdir -p odc
                  tar -C "$WORKSPACE" -cz . \
                  | docker run --rm -i \
                      -v dependency-check-data:/usr/share/dependency-check/data \
                      --entrypoint sh owasp/dependency-check:latest -lc '
                        set -eux
                        mkdir -p /src /report
                        tar -xz -C /src
                        /usr/share/dependency-check/bin/dependency-check.sh \
                            --scan /src \
                            --format HTML \
                            --out /report \
                            --failOnCVSS 7 || true
                        cat /report/dependency-check-report.html
                      '
                '''
            }
            post {
                always {
                    archiveArtifacts artifacts: '**/dependency-check-report.html', allowEmptyArchive: true
                }
            }
        }

        stage('Build Image') {
            steps {
                sh '''
                  set -eux
                  docker build -t $DOCKER_REGISTRY/$DOCKER_IMAGE:${BUILD_NUMBER} \
                               -t $DOCKER_REGISTRY/$DOCKER_IMAGE:latest .
                '''
            }
        }

        stage('Run & Verify') {
            steps {
                sh '''
                  set -eux
                  # Run the container on port 3000
                  CID=$(docker run -d -p 3000:8080 $DOCKER_REGISTRY/$DOCKER_IMAGE:${BUILD_NUMBER})

                  # Give app a few seconds to start
                  sleep 5

                  # Test the "/" endpoint
                  RESPONSE=$(curl -s http://localhost:3000/ || true)
                  echo "Response: $RESPONSE"

                  if [ "$RESPONSE" != "Hello World!" ]; then
                    echo "App verification failed!"
                    docker logs $CID || true
                    docker stop $CID || true
                    exit 1
                  fi

                  echo "App verification passed !!"
                  docker stop $CID
                '''
            }
        }

        stage('Push Image') {
            steps {
                withCredentials([usernamePassword(credentialsId: 'docker-hub-credentials',
                                                 usernameVariable: 'USER',
                                                 passwordVariable: 'PASS')]) {
                    sh '''
                      set -eux
                      echo "$PASS" | docker login -u "$USER" --password-stdin $DOCKER_REGISTRY
                      docker push $DOCKER_REGISTRY/$DOCKER_IMAGE:${BUILD_NUMBER}
                      docker push $DOCKER_REGISTRY/$DOCKER_IMAGE:latest
                    '''
                }
            }
        }
    }

    post {
        always {
            echo "Pipeline completed. Logs, test results, and reports archived."
        }
    }
}
